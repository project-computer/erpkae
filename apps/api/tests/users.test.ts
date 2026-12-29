import { beforeEach, describe, expect, test } from 'bun:test';
import { db } from '../src/db';
import { createApp, type App } from '../src/app';
import type { UserAccount } from '../src/types';
import { client, DEMO, PASSWORD, resetDatabase } from './helpers';

const USERS = '/api/users';
const NEW_PASSWORD = 'a-strong-password';

const as = async (app: App, username: string, password = PASSWORD) => {
  const api = client(app);
  await api.call('POST', '/api/auth/login', { username, password });
  return api;
};

const sessionCount = (userId?: string): number => {
  const row = userId
    ? db.query('SELECT COUNT(*) AS count FROM sessions WHERE user_id = ?').get(userId)
    : db.query('SELECT COUNT(*) AS count FROM sessions').get();
  return (row as { count: number }).count;
};

const auditActions = (entityId: string) =>
  (db.query('SELECT action FROM audit_log WHERE entity_type = ? AND entity_id = ? ORDER BY id').all('user', entityId) as { action: string }[]).map((row) => row.action);

describe('user management (admin)', () => {
  let app: App;
  let admin: ReturnType<typeof client>;
  beforeEach(async () => {
    resetDatabase();
    app = createApp();
    admin = await as(app, DEMO.admin);
  });

  test('lists accounts without password data', async () => {
    const response = await admin.call<UserAccount[]>('GET', USERS);
    expect(response.status).toBe(200);
    expect(response.body).toEqual([
      { id: 'u_engineer', username: 'somchai', name: 'สมชาย กิตติพงษ์', role: 'engineer', active: true, createdAt: expect.any(String) },
      { id: 'u_warehouse', username: 'niran', name: 'นิรันดร์ พงษ์ไทย', role: 'warehouse', active: true, createdAt: expect.any(String) },
      { id: 'u_office', username: 'ploy', name: 'พลอย ศรีสมุทร', role: 'office', active: true, createdAt: expect.any(String) },
      { id: 'u_admin', username: 'krit', name: 'กฤษณ์ ธนวัฒน์', role: 'admin', active: true, createdAt: expect.any(String) },
    ]);
    expect(JSON.stringify(response.body)).not.toMatch(/password|hash|scrypt/);
  });

  test('every route is closed to other roles and to anonymous callers', async () => {
    for (const username of [DEMO.engineer, DEMO.warehouse, DEMO.office]) {
      const other = await as(app, username);
      expect((await other.call('GET', USERS)).status).toBe(403);
      expect((await other.call('POST', USERS, { username: 'x.y-z_1', name: 'X', role: 'admin', password: NEW_PASSWORD })).status).toBe(403);
      expect((await other.call('PATCH', `${USERS}/u_engineer/password`, { newPassword: NEW_PASSWORD })).status).toBe(403);
      expect((await other.call('PATCH', `${USERS}/u_engineer`, { active: false })).status).toBe(403);
    }
    const anonymous = client(app);
    expect((await anonymous.call('GET', USERS)).status).toBe(401);
    expect((await anonymous.call('PATCH', `${USERS}/u_engineer`, { active: false })).status).toBe(401);
  });

  test('creates an account that can sign in', async () => {
    const response = await admin.call<UserAccount>('POST', USERS, {
      username: 'Somsak.W',
      name: 'สมศักดิ์ วงศ์ใหญ่',
      role: 'engineer',
      password: NEW_PASSWORD,
    });
    expect(response.status).toBe(200);
    expect(response.body.id).toMatch(/^u_[0-9a-f-]{36}$/);
    expect(response.body).toMatchObject({ username: 'somsak.w', name: 'สมศักดิ์ วงศ์ใหญ่', role: 'engineer', active: true });

    const fresh = await as(app, 'somsak.w', NEW_PASSWORD);
    expect((await fresh.call('GET', '/api/auth/me')).body).toMatchObject({ username: 'somsak.w', role: 'engineer' });
    expect(auditActions(response.body.id)).toEqual(['user.create']);
  });

  test('rejects taken usernames, weak passwords and unknown roles', async () => {
    const base = { username: 'newperson', name: 'New', role: 'engineer', password: NEW_PASSWORD };
    const create = (overrides: Partial<typeof base>) => admin.call('POST', USERS, { ...base, ...overrides });

    // The demo usernames are taken, whatever the case.
    expect((await create({ username: 'KRIT' })).status).toBe(409);
    expect((await create({ password: 'short' })).status).toBe(422);
    expect((await create({ role: 'superadmin' })).status).toBe(422);
    expect((await create({ username: 'has space' })).status).toBe(422);
    expect((await create({ username: 'ab' })).status).toBe(422);
    expect((await create({ name: '   ' })).status).toBe(422);
    expect(sessionCount()).toBe(1); // still only the admin's own session
  });

  test('resetting a password signs that account out everywhere', async () => {
    const engineer = await as(app, DEMO.engineer);
    expect((await engineer.call('GET', '/api/auth/me')).status).toBe(200);

    const reset = await admin.call<UserAccount>('PATCH', `${USERS}/u_engineer/password`, { newPassword: NEW_PASSWORD });
    expect(reset.status).toBe(200);
    expect(reset.body).toMatchObject({ username: 'somchai', active: true });

    expect((await engineer.call('GET', '/api/auth/me')).status).toBe(401);
    expect((await client(app).call('POST', '/api/auth/login', { username: DEMO.engineer, password: PASSWORD })).status).toBe(401);
    expect((await as(app, DEMO.engineer, NEW_PASSWORD)).cookie()).not.toBeNull();
    expect(auditActions('u_engineer')).toEqual(['user.password_reset']);
  });

  test('a deactivated account cannot sign in and loses its sessions at once', async () => {
    const engineer = await as(app, DEMO.engineer);

    const off = await admin.call<UserAccount>('PATCH', `${USERS}/u_engineer`, { active: false });
    expect(off.body).toMatchObject({ username: 'somchai', active: false });
    expect((await engineer.call('GET', '/api/auth/me')).status).toBe(401);

    const refused = await client(app).call('POST', '/api/auth/login', { username: DEMO.engineer, password: PASSWORD });
    expect(refused.status).toBe(403);
    expect(refused.body).toEqual({ message: 'บัญชีนี้ถูกปิดใช้งาน กรุณาติดต่อผู้ดูแลระบบ' });
    expect(sessionCount('u_engineer')).toBe(0);

    // Reactivating brings the account back with the same password and history.
    await admin.call('PATCH', `${USERS}/u_engineer`, { active: true });
    expect((await as(app, DEMO.engineer)).cookie()).not.toBeNull();
    expect(auditActions('u_engineer')).toEqual(['user.disable', 'user.enable']);
  });

  test('accounts are never deleted, so history keeps its actors', async () => {
    const before = (db.query('SELECT COUNT(*) AS count FROM users').get() as { count: number }).count;
    await admin.call('PATCH', `${USERS}/u_office`, { active: false });
    expect(db.query('SELECT COUNT(*) AS count FROM users').get()).toEqual({ count: before });
    // No route deletes anything.
    expect((await admin.call('DELETE', `${USERS}/u_office`)).status).toBe(404);
  });

  test('an admin cannot lock themselves (or the company) out', async () => {
    const response = await admin.call('PATCH', `${USERS}/u_admin`, { active: false });
    expect(response.status).toBe(400);
    expect(response.body).toEqual({ message: 'ไม่สามารถปิดใช้งานบัญชีของตัวเองได้' });
    expect((await admin.call('GET', '/api/auth/me')).status).toBe(200);
  });

  test('unknown accounts are 404', async () => {
    expect((await admin.call('PATCH', `${USERS}/u_nope/password`, { newPassword: NEW_PASSWORD })).status).toBe(404);
    expect((await admin.call('PATCH', `${USERS}/u_nope`, { active: false })).status).toBe(404);
    expect((await admin.call('PATCH', `${USERS}/u_nope`, { active: 'yes' })).status).toBe(422);
  });
});
