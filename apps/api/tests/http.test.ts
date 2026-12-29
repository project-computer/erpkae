import { beforeEach, describe, expect, spyOn, test } from 'bun:test';
import { db } from '../src/db';
import { createApp, type App } from '../src/app';
import { client, DEMO, ORIGIN, PASSWORD, resetDatabase } from './helpers';

const WEB = 'http://localhost:5173';
const EVIL = 'https://evil.example';
const LOGIN = '/api/auth/login';
const credentials = { username: DEMO.admin, password: PASSWORD };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

describe('HTTP layer', () => {
  let app: App;
  beforeEach(() => {
    resetDatabase();
    app = createApp();
  });

  test('every response, including errors, is JSON with a request id', async () => {
    const api = client(app);
    for (const [method, path, body] of [
      ['GET', '/api/does-not-exist', undefined],
      ['GET', '/api/projects', undefined],
      ['POST', LOGIN, { username: 'a' }],
    ] as const) {
      const response = await api.call(method, path, body);
      expect(response.headers.get('content-type')).toContain('application/json');
      expect(response.headers.get('x-request-id')).toMatch(UUID);
      expect(response.body).toHaveProperty('message');
    }
    expect((await api.call('GET', '/api/does-not-exist')).body).toEqual({ message: 'ไม่พบ endpoint ที่ร้องขอ' });
  });

  test('a valid incoming request id is echoed, anything else is replaced', async () => {
    const api = client(app);
    const echoed = await api.call('GET', '/api/projects', undefined, { 'x-request-id': 'web-abc-12345678' });
    expect(echoed.headers.get('x-request-id')).toBe('web-abc-12345678');

    const replaced = await api.call('GET', '/api/projects', undefined, { 'x-request-id': 'id with spaces\n' });
    expect(replaced.headers.get('x-request-id')).toMatch(UUID);
  });

  test('every response carries the browser security headers', async () => {
    const api = client(app);
    for (const response of [await api.call('GET', '/api/projects'), await api.call('GET', '/api/nope')]) {
      expect(response.headers.get('x-content-type-options')).toBe('nosniff');
      expect(response.headers.get('x-frame-options')).toBe('DENY');
      expect(response.headers.get('referrer-policy')).toBe('no-referrer');
      expect(response.headers.get('permissions-policy')).toContain('camera=()');
      expect(response.headers.get('content-security-policy')).toBe(
        "default-src 'none'; frame-ancestors 'none'"
      );
      expect(response.headers.get('x-permitted-cross-domain-policies')).toBe('none');
    }
  });

  test('oversized request bodies are refused with a JSON 413', async () => {
    const big = JSON.stringify({ username: 'krit', password: 'x'.repeat(70_000) });
    const response = await app.handle(
      new Request(`${ORIGIN}${LOGIN}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Content-Length': String(Buffer.byteLength(big)) },
        body: big,
      })
    );
    expect(response.status).toBe(413);
    expect(await response.json()).toEqual({ message: 'ข้อมูลมีขนาดใหญ่เกินไป' });
    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
    expect(response.headers.get('x-request-id')).toMatch(UUID);
  });

  test('invalid input is a 422 that says nothing about the schema', async () => {
    const api = client(app);
    await api.login(DEMO.admin);

    const missing = await api.call('POST', '/api/projects', {});
    const wrongType = await api.call('POST', '/api/projects', { name: 42 });
    const badLimit = await api.call('GET', '/api/requisitions?limit=0');
    const badStatus = await api.call('GET', '/api/requisitions?status=shipped');
    for (const response of [missing, wrongType, badLimit, badStatus]) {
      expect(response.status).toBe(422);
      expect(response.body).toEqual({ message: 'ข้อมูลไม่ถูกต้อง' });
    }
  });

  test('a body that is not JSON is a 400', async () => {
    const response = await app.handle(
      new Request(`${ORIGIN}${LOGIN}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{"username": "krit", ',
      })
    );
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ message: 'ข้อมูลไม่ถูกต้อง' });
  });

  test('an unexpected failure is a 500 that hides the details but reports an id', async () => {
    const errorLog = spyOn(console, 'error').mockImplementation(() => {});
    // Make the login handler hit the database in a way it does not expect.
    db.query('ALTER TABLE sessions RENAME TO sessions_hidden').run();
    try {
      const response = await client(app, { 'x-request-id': 'report-me-12345678' }).call('POST', LOGIN, credentials);

      expect(response.status).toBe(500);
      expect(response.body).toEqual({ message: 'เกิดข้อผิดพลาดภายในระบบ', requestId: 'report-me-12345678' });
      expect(JSON.stringify(response.body)).not.toMatch(/sessions|sqlite|SQLITE|at /i);

      // The details are in the server log, tied to the same id.
      const logged = JSON.parse(errorLog.mock.calls[0]![0] as string) as Record<string, unknown>;
      expect(logged).toMatchObject({ level: 'error', requestId: 'report-me-12345678', path: LOGIN });
      expect(String(logged.message)).toContain('sessions');
      expect(logged.stack).toEqual(expect.any(String));
    } finally {
      db.query('ALTER TABLE sessions_hidden RENAME TO sessions').run();
      errorLog.mockRestore();
    }
  });

  test('API responses are never cached, successful or not', async () => {
    const api = client(app);
    expect((await api.call('GET', '/api/projects')).headers.get('cache-control')).toBe('no-store');

    await api.login(DEMO.office);
    for (const [method, path, body] of [
      ['GET', '/api/projects', undefined],
      ['GET', '/api/does-not-exist', undefined],
      ['GET', '/api/requisitions?limit=0', undefined],
      ['POST', '/api/projects', { name: 'P' }],
      ['POST', '/api/projects', { name: '' }],
    ] as const) {
      const response = await api.call(method, path, body);
      expect(response.status).toBeLessThan(500);
      expect(response.headers.get('cache-control')).toBe('no-store');
      expect(response.headers.get('x-content-type-options')).toBe('nosniff');
    }
  });
});

describe('cross-origin requests', () => {
  let app: App;
  beforeEach(() => {
    resetDatabase();
    app = createApp();
  });

  test('the web app may use its session cookie; other origins get no CORS headers', async () => {
    for (const web of ['http://localhost:5173', 'http://127.0.0.1:5173']) {
      const allowed = await client(app, { Origin: web }).call('GET', '/api/auth/me');
      // The exact origin, never "*": a wildcard cannot be combined with credentials.
      expect(allowed.headers.get('access-control-allow-origin')).toBe(web);
      expect(allowed.headers.get('access-control-allow-credentials')).toBe('true');
      expect(allowed.headers.get('vary')).toBe('Origin');
    }

    const denied = await client(app, { Origin: EVIL }).call('GET', '/api/auth/me');
    expect(denied.headers.get('access-control-allow-origin')).toBeNull();
  });

  test('the web app is told which extra headers it may read', async () => {
    const response = await client(app, { Origin: WEB }).call('GET', '/api/auth/me');
    const exposed = response.headers.get('access-control-expose-headers')!;
    expect(exposed.split(/,\s*/)).toEqual(['x-request-id', 'retry-after']);
  });

  test('the preflight for a cookie login is approved', async () => {
    const response = await app.handle(
      new Request(`${ORIGIN}${LOGIN}`, {
        method: 'OPTIONS',
        headers: {
          Origin: WEB,
          'Access-Control-Request-Method': 'POST',
          'Access-Control-Request-Headers': 'content-type',
        },
      })
    );
    expect(response.status).toBe(204);
    expect(response.headers.get('access-control-allow-origin')).toBe(WEB);
    expect(response.headers.get('access-control-allow-credentials')).toBe('true');
    expect(response.headers.get('access-control-allow-methods')).toBe('GET, POST, PATCH, OPTIONS');
    expect(response.headers.get('access-control-allow-headers')).toContain('Content-Type');
    expect(response.headers.get('access-control-max-age')).toBe('600');
  });

  test('a preflight from another origin is not approved', async () => {
    const response = await app.handle(
      new Request(`${ORIGIN}${LOGIN}`, {
        method: 'OPTIONS',
        headers: { Origin: EVIL, 'Access-Control-Request-Method': 'POST' },
      })
    );
    expect(response.headers.get('access-control-allow-origin')).toBeNull();
  });

  test('WEB_ORIGIN sets the allowed origins for a deployment', async () => {
    process.env.WEB_ORIGIN = 'https://app.example.com, https://www.example.com';
    try {
      const deployed = createApp();
      const allowed = await client(deployed, { Origin: 'https://app.example.com' }).call('GET', '/api/auth/me');
      expect(allowed.headers.get('access-control-allow-origin')).toBe('https://app.example.com');

      // The development origins are no longer accepted once WEB_ORIGIN is set.
      const dev = await client(deployed, { Origin: WEB }).call('POST', LOGIN, credentials);
      expect(dev.headers.get('access-control-allow-origin')).toBeNull();
      expect(dev.status).toBe(403);
    } finally {
      delete process.env.WEB_ORIGIN;
    }
  });

  test('state-changing requests from another origin are refused before anything runs', async () => {
    const api = client(app);
    await api.login(DEMO.admin);
    const session = api.cookie()!;

    const forged = await client(app, { Cookie: session, Origin: EVIL }).call('POST', '/api/auth/logout');
    expect(forged.status).toBe(403);
    expect(forged.body).toEqual({ message: 'คำขอมาจากแหล่งที่ไม่ได้รับอนุญาต' });
    // The logout did not happen.
    expect((await client(app, { Cookie: session }).call('GET', '/api/auth/me')).status).toBe(200);

    // The web app itself, and clients that send no Origin at all, are allowed through.
    expect((await client(app, { Origin: WEB }).call('POST', LOGIN, credentials)).status).toBe(200);
    expect((await client(app).call('POST', LOGIN, credentials)).status).toBe(200);
    expect((await client(app, { Origin: EVIL }).call('GET', '/api/auth/me')).status).toBe(401);
  });
});

describe('GET /health', () => {
  beforeEach(resetDatabase);

  test('reports the running version and whether this is demo data', async () => {
    const response = await client(createApp()).call('GET', '/health');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      ok: true,
      service: 'erpkae-api',
      version: '1.0.0',
      commit: null,
      demo: true,
    });
    expect(response.headers.get('cache-control')).toBeNull();
  });

  test('reports the commit the build was made from', async () => {
    process.env.APP_COMMIT = '3d47112';
    try {
      const response = await client(createApp()).call('GET', '/health');
      expect(response.body).toMatchObject({ commit: '3d47112' });
    } finally {
      delete process.env.APP_COMMIT;
    }
  });

  test('says so when the database holds no demo data', async () => {
    db.query("DELETE FROM app_meta WHERE key = 'demo_data'").run();
    expect((await client(createApp()).call('GET', '/health')).body).toMatchObject({ demo: false });
  });
});

describe('request log', () => {
  beforeEach(resetDatabase);

  test('one JSON line per request, none for health checks', async () => {
    // Earlier tests' lines are written after their responses went out; let them land first.
    await Bun.sleep(20);

    const logged: Record<string, unknown>[] = [];
    const log = spyOn(console, 'log').mockImplementation((line: string) => {
      if (typeof line === 'string' && line.startsWith('{"level":')) logged.push(JSON.parse(line));
    });
    try {
      const api = client(createApp(), { 'x-request-id': 'log-line-12345678' });
      await api.call('GET', '/health');
      await api.call('GET', '/api/projects');
      await api.call('GET', '/api/does-not-exist');
      // This request's line is written after the response has gone out, so the caller is not kept waiting.
      await Bun.sleep(20);

      expect(logged).toEqual([
        {
          level: 'info',
          requestId: 'log-line-12345678',
          method: 'GET',
          path: '/api/projects',
          status: 401,
          ms: expect.any(Number),
        },
        expect.objectContaining({ path: '/api/does-not-exist', status: 404 }),
      ]);
    } finally {
      log.mockRestore();
    }
  });
});
