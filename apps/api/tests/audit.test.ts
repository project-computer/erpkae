import { beforeEach, describe, expect, test } from 'bun:test';
import { db } from '../src/db';
import { createApp, type App } from '../src/app';
import type { AuditEntry, AuditPage } from '../src/types';
import { client, DEMO, resetDatabase } from './helpers';

const AUDIT = '/api/audit';

const as = async (app: App, username: string) => {
  const api = client(app);
  await api.login(username);
  return api;
};

/** Runs a few unrelated actions so the trail has different kinds of entries. */
async function recordActivity(app: App): Promise<void> {
  await (await as(app, DEMO.office)).call('POST', '/api/projects', { name: 'Audit site' });
  await (await as(app, DEMO.engineer)).call('POST', '/api/requisitions', { projectId: 'p1', taskId: 't1', itemId: 'i1', qty: 1 });
  await (await as(app, DEMO.engineer)).call('PATCH', '/api/tasks/t2/progress', { delta: 5 });
  await (await as(app, DEMO.warehouse)).call('POST', '/api/inventory/i1/receive', { qty: 10 });
}

describe('GET /api/audit', () => {
  let app: App;
  beforeEach(() => {
    resetDatabase();
    app = createApp();
  });

  test('admin and office may read it; others may not', async () => {
    await recordActivity(app);
    for (const username of [DEMO.admin, DEMO.office]) {
      expect((await (await as(app, username)).call('GET', AUDIT)).status).toBe(200);
    }
    for (const username of [DEMO.engineer, DEMO.warehouse]) {
      expect((await (await as(app, username)).call('GET', AUDIT)).status).toBe(403);
    }
    expect((await client(app).call('GET', AUDIT)).status).toBe(401);
  });

  test('lists the newest action first with who did it and the facts', async () => {
    await recordActivity(app);
    const page = (await (await as(app, DEMO.admin)).call<AuditPage>('GET', AUDIT)).body;

    expect(page.items.map((entry) => entry.action)).toEqual([
      'inventory.receive',
      'task.progress',
      'requisition.create',
      'project.create',
    ]);
    const [receive, , create, project] = page.items as [AuditEntry, AuditEntry, AuditEntry, AuditEntry];
    expect(receive).toMatchObject({ userName: 'นิรันดร์ พงษ์ไทย', entityType: 'inventory', entityId: 'i1', detail: { qty: 10, stockAfter: 250 } });
    expect(create).toMatchObject({ userName: 'สมชาย กิตติพงษ์', entityType: 'requisition', detail: { itemId: 'i1', qty: 1 } });
    expect(project).toMatchObject({ userName: 'พลอย ศรีสมุทร', entityType: 'project', detail: { name: 'Audit site' } });
    for (const entry of page.items) expect(entry.at).toMatch(/^20\d\d-.*Z$/);
    // Entries are numbered in the order they happened.
    expect(page.items.map((entry) => entry.id)).toEqual([...page.items.map((entry) => entry.id)].sort((a, b) => b - a));
  });

  test('filters by entity type and id, and by entity id alone', async () => {
    await recordActivity(app);
    const admin = await as(app, DEMO.admin);

    const requisitions = (await admin.call<AuditPage>('GET', `${AUDIT}?entityType=requisition`)).body.items;
    expect(requisitions.map((entry) => entry.action)).toEqual(['requisition.create']);

    const cement = (await admin.call<AuditPage>('GET', `${AUDIT}?entityId=i1`)).body.items;
    expect(cement.map((entry) => entry.action)).toEqual(['inventory.receive']);

    const none = (await admin.call<AuditPage>('GET', `${AUDIT}?entityType=nothing`)).body.items;
    expect(none).toEqual([]);
  });

  test('limits how many entries come back', async () => {
    const office = await as(app, DEMO.office);
    for (let n = 1; n <= 7; n++) await office.call('POST', '/api/projects', { name: `Site ${n}` });

    expect((await office.call<AuditPage>('GET', `${AUDIT}?limit=3`)).body.items).toHaveLength(3);
    expect((await office.call<AuditPage>('GET', `${AUDIT}?limit=1`)).body.items[0]!.detail).toEqual({ name: 'Site 7' });
    expect((await office.call('GET', `${AUDIT}?limit=0`)).status).toBe(422);
    expect((await office.call('GET', `${AUDIT}?limit=501`)).status).toBe(422);
  });

  test('keeps the name of an account that was deactivated afterwards', async () => {
    await (await as(app, DEMO.office)).call('POST', '/api/projects', { name: 'By Ploy' });
    const admin = await as(app, DEMO.admin);
    await admin.call('PATCH', '/api/users/u_office', { active: false });

    const entries = (await admin.call<AuditPage>('GET', `${AUDIT}?entityType=project`)).body.items;
    expect(entries[0]).toMatchObject({ userName: 'พลอย ศรีสมุทร', action: 'project.create' });
  });

  test('nothing is written for reads or refused requests', async () => {
    const engineer = await as(app, DEMO.engineer);
    await engineer.call('GET', '/api/projects');
    await engineer.call('GET', '/api/requisitions?q=cement');
    await engineer.call('POST', '/api/projects', { name: 'Not allowed' });
    await client(app).call('GET', '/api/projects');

    expect((db.query('SELECT COUNT(*) AS count FROM audit_log').get() as { count: number }).count).toBe(0);
  });
});
