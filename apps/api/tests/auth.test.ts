import { beforeEach, describe, expect, test } from 'bun:test';
import { createHash } from 'node:crypto';
import { db } from '../src/db';
import { hashToken } from '../src/auth';
import { createApp, type App } from '../src/app';
import { client, DEMO, PASSWORD, resetDatabase } from './helpers';

const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');
const LOGIN = '/api/auth/login';
const ME = '/api/auth/me';
const WINDOW_SECONDS = 15 * 60;

const tokenOf = (setCookie: string | null) => setCookie!.split(';')[0]!.slice('erp_session='.length);
const sessionCount = () => (db.query('SELECT COUNT(*) AS count FROM sessions').get() as { count: number }).count;

describe('signing in', () => {
  let app: App;
  beforeEach(() => {
    resetDatabase();
    app = createApp();
  });

  test('returns the user and puts the session in an HttpOnly cookie, never in the body', async () => {
    const api = client(app);
    const response = await api.login(DEMO.admin);

    expect(response.body).toEqual({
      user: { id: 'u_admin', username: 'krit', name: 'กฤษณ์ ธนวัฒน์', role: 'admin' },
    });

    const cookie = response.headers.get('set-cookie')!;
    expect(cookie).toMatch(/^erp_session=[0-9a-f]{64}; /);
    for (const attribute of ['Path=/', 'HttpOnly', 'SameSite=Lax', 'Max-Age=604800']) {
      expect(cookie).toContain(`; ${attribute}`);
    }
    // Development runs on plain http, where browsers refuse Secure cookies.
    expect(cookie).not.toContain('Secure');
    expect((await api.call('GET', ME)).body).toEqual(response.body.user);
  });

  test('marks the cookie Secure in production', async () => {
    process.env.NODE_ENV = 'production';
    try {
      const response = await client(app).login(DEMO.admin);
      expect(response.headers.get('set-cookie')).toContain('; Secure');

      // Clearing the cookie carries the same attributes, so browsers accept the replacement.
      const cleared = await client(app).call('POST', '/api/auth/logout');
      expect(cleared.headers.get('set-cookie')).toBe(
        'erp_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0; Secure'
      );
    } finally {
      process.env.NODE_ENV = 'test';
    }
  });

  test('stores only a hash of the session token', async () => {
    const response = await client(app).login(DEMO.admin);
    const token = tokenOf(response.headers.get('set-cookie'));

    const rows = db.query('SELECT token FROM sessions').all() as { token: string }[];
    expect(rows).toEqual([{ token: sha256(token) }]);
    expect(JSON.stringify(rows)).not.toContain(token);
    expect(hashToken(token)).toBe(rows[0]!.token);
  });

  test('a wrong password and an unknown user get the same 401, and no session', async () => {
    const api = client(app);
    const wrongPassword = await api.call('POST', LOGIN, { username: DEMO.admin, password: 'nope' });
    const unknownUser = await api.call('POST', LOGIN, { username: 'nobody', password: PASSWORD });

    expect(wrongPassword.status).toBe(401);
    expect(unknownUser.status).toBe(401);
    expect(wrongPassword.body).toEqual(unknownUser.body);
    expect(wrongPassword.headers.get('set-cookie')).toBeNull();
    expect(sessionCount()).toBe(0);
  });

  test('the username is case-insensitive and surrounding spaces are ignored', async () => {
    const response = await client(app).call('POST', LOGIN, { username: '  Krit ', password: PASSWORD });
    expect(response.status).toBe(200);
  });

  test('empty credentials are rejected before any password check', async () => {
    const response = await client(app).call('POST', LOGIN, { username: '', password: '' });
    expect(response.status).toBe(422);
    expect(sessionCount()).toBe(0);
  });
});

describe('sessions', () => {
  let app: App;
  beforeEach(() => {
    resetDatabase();
    app = createApp();
  });

  test('requests without a session are refused on every API route', async () => {
    const api = client(app);
    for (const path of ['/api/auth/me', '/api/projects', '/api/requisitions', '/api/inventory', '/api/users', '/api/audit']) {
      expect((await api.call('GET', path)).status).toBe(401);
    }
    // A well-formed body: only the missing session can be the reason it is refused.
    const body = { projectId: 'p1', taskId: 't1', itemId: 'i1', qty: 1 };
    expect((await api.call('POST', '/api/requisitions', body)).status).toBe(401);
    expect((await api.call('POST', '/api/projects', { name: 'New project' })).status).toBe(401);
  });

  test('an unknown or forged token is not a session', async () => {
    const api = client(app, { Cookie: 'erp_session=' + 'f'.repeat(64) });
    expect((await api.call('GET', ME)).status).toBe(401);
  });

  test('logout clears the cookie and deletes the session', async () => {
    const api = client(app);
    await api.login(DEMO.office);
    expect(sessionCount()).toBe(1);

    const response = await api.call('POST', '/api/auth/logout');
    expect(response.status).toBe(200);
    expect(response.headers.get('set-cookie')).toBe('erp_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0');
    expect(sessionCount()).toBe(0);
    expect((await api.call('GET', ME)).status).toBe(401);
  });

  test('logout without a session is not an error', async () => {
    const response = await client(app).call('POST', '/api/auth/logout');
    expect(response.status).toBe(200);
  });

  test('a Bearer token is still accepted for non-browser clients', async () => {
    const token = tokenOf((await client(app).login(DEMO.engineer)).headers.get('set-cookie'));
    const api = client(app, { Authorization: `Bearer ${token}` });

    expect((await api.call('GET', ME)).body).toMatchObject({ username: 'somchai', role: 'engineer' });
    expect((await api.call('POST', '/api/auth/logout')).status).toBe(200);
    expect((await client(app, { Authorization: `Bearer ${token}` }).call('GET', ME)).status).toBe(401);
  });
});

describe('changing the password', () => {
  let app: App;
  beforeEach(() => {
    resetDatabase();
    app = createApp();
  });

  const change = (api: ReturnType<typeof client>, currentPassword: string, newPassword: string) =>
    api.call('POST', '/api/auth/password', { currentPassword, newPassword });

  test('requires a session', async () => {
    const response = await change(client(app), PASSWORD, 'a-new-password');
    expect(response.status).toBe(401);
  });

  test('a wrong current password is a 400 and keeps the session', async () => {
    const api = client(app);
    await api.login(DEMO.engineer);

    const response = await change(api, 'not-the-password', 'a-new-password');
    expect(response.status).toBe(400);
    expect((await api.call('GET', ME)).status).toBe(200);
    expect((await client(app).call('POST', LOGIN, { username: DEMO.engineer, password: PASSWORD })).status).toBe(200);
  });

  test('the new password must differ and be at least 8 characters', async () => {
    const api = client(app);
    await api.login(DEMO.engineer);

    expect((await change(api, PASSWORD, PASSWORD)).status).toBe(400);
    expect((await change(api, PASSWORD, 'short')).status).toBe(422);
  });

  test('repeated wrong current passwords are throttled per account', async () => {
    let clock = 1_700_000_000_000;
    const throttled = createApp({ now: () => clock });
    const api = client(throttled);
    await api.login(DEMO.engineer);

    for (let i = 0; i < 5; i++) {
      expect((await change(api, 'not-the-password', 'a-new-password')).status).toBe(400);
    }
    const blocked = await change(api, PASSWORD, 'a-new-password');
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get('retry-after')).toBe(String(WINDOW_SECONDS));
    // The blocked attempt did not change the password.
    expect((await client(throttled).call('POST', LOGIN, { username: DEMO.engineer, password: PASSWORD })).status).toBe(200);

    // The limit is per account: another signed-in user can still change their password.
    const other = client(throttled);
    await other.login(DEMO.office);
    expect((await change(other, 'not-the-password', 'a-new-password')).status).toBe(400);

    clock += WINDOW_SECONDS * 1000 + 1000;
    expect((await change(api, PASSWORD, 'a-new-password')).status).toBe(200);
  });

  test('signs out every other session and keeps the current one', async () => {
    const phone = client(app);
    await phone.login(DEMO.engineer);
    const laptop = client(app);
    await laptop.login(DEMO.engineer);

    expect((await change(laptop, PASSWORD, 'a-new-password')).status).toBe(200);

    // Still signed in where the password was changed; signed out everywhere else.
    expect((await laptop.call('GET', ME)).status).toBe(200);
    expect((await phone.call('GET', ME)).status).toBe(401);

    const old = await client(app).call('POST', LOGIN, { username: DEMO.engineer, password: PASSWORD });
    const fresh = await client(app).call('POST', LOGIN, { username: DEMO.engineer, password: 'a-new-password' });
    expect(old.status).toBe(401);
    expect(fresh.status).toBe(200);
  });
});

describe('login throttling', () => {
  const IP = { 'x-forwarded-for': '203.0.113.7' };
  let clock: number;
  let app: App;

  beforeEach(() => {
    resetDatabase();
    clock = 1_700_000_000_000;
    // Production runs behind Cloudflare Tunnel with TRUST_PROXY=true; these tests exercise
    // per-visitor limits through the forwarded headers that the tunnel sets.
    app = createApp({ now: () => clock, trustProxy: true });
  });

  const fail = (username: string, headers: Record<string, string> = IP) =>
    client(app, headers).call('POST', LOGIN, { username, password: 'wrong-password' });

  test('ten failed attempts for one account block it for the rest of the window', async () => {
    for (let i = 0; i < 10; i++) expect((await fail(DEMO.admin)).status).toBe(401);

    const blocked = await client(app, IP).call('POST', LOGIN, { username: DEMO.admin, password: PASSWORD });
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get('retry-after')).toBe(String(WINDOW_SECONDS));
    expect(blocked.headers.get('set-cookie')).toBeNull();
  });

  test('the block ends when the window has passed', async () => {
    for (let i = 0; i < 10; i++) await fail(DEMO.admin);
    clock += WINDOW_SECONDS * 1000 + 1000;

    const response = await client(app, IP).call('POST', LOGIN, { username: DEMO.admin, password: PASSWORD });
    expect(response.status).toBe(200);
  });

  test('the account is matched case-insensitively', async () => {
    for (let i = 0; i < 5; i++) await fail(DEMO.admin);
    for (let i = 0; i < 5; i++) await fail(DEMO.admin.toUpperCase());
    expect((await fail('KRIT')).status).toBe(429);
  });

  test('a successful login clears the account counter but not the IP counter', async () => {
    for (let i = 0; i < 9; i++) await fail(DEMO.admin);
    const success = await client(app, IP).call('POST', LOGIN, { username: DEMO.admin, password: PASSWORD });
    expect(success.status).toBe(200);

    for (let i = 0; i < 9; i++) expect((await fail(DEMO.admin)).status).toBe(401);
    expect((await fail(DEMO.admin)).status).toBe(401);
    expect((await fail(DEMO.admin)).status).toBe(429);
  });

  test('one address cannot try thirty passwords across many accounts', async () => {
    for (let i = 0; i < 30; i++) expect((await fail(`user-${i}`)).status).toBe(401);

    // A different address is unaffected; this one is blocked even for an account never tried.
    expect((await fail(DEMO.admin, { 'x-forwarded-for': '198.51.100.9' })).status).toBe(401);
    const blocked = await fail('never-tried');
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get('retry-after')).toBe(String(WINDOW_SECONDS));
  });

  test('Cloudflare header wins over X-Forwarded-For', async () => {
    const headers = { 'x-forwarded-for': '203.0.113.7', 'cf-connecting-ip': '198.51.100.9' };
    for (let i = 0; i < 10; i++) await fail(DEMO.admin, headers);

    expect((await fail(DEMO.admin, headers)).status).toBe(429);
    expect((await fail(DEMO.admin, IP)).status).toBe(401);
  });

  test('forwarded client-IP headers are ignored unless TRUST_PROXY is enabled', async () => {
    // Without trustProxy, every request shares the socket address, so rotating spoofed headers
    // cannot create fresh rate-limit buckets.
    const direct = createApp({ now: () => clock });
    for (let i = 0; i < 10; i++) {
      const spoofed = { 'cf-connecting-ip': `198.51.100.${i}`, 'x-forwarded-for': `203.0.113.${i}` };
      expect((await client(direct, spoofed).call('POST', LOGIN, { username: DEMO.admin, password: 'wrong-password' })).status).toBe(401);
    }
    const blocked = await client(direct, { 'cf-connecting-ip': '192.0.2.99' }).call('POST', LOGIN, {
      username: DEMO.admin,
      password: PASSWORD,
    });
    expect(blocked.status).toBe(429);
  });

  test('a blocked attempt does not extend the block', async () => {
    for (let i = 0; i < 10; i++) await fail(DEMO.admin);
    clock += 5 * 60 * 1000;

    const blocked = await fail(DEMO.admin);
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get('retry-after')).toBe(String(WINDOW_SECONDS - 5 * 60));
  });
});
