import { expect } from 'bun:test';
import { db, seedDemoData, seedUsers } from '../src/db';
import { createApp, type App } from '../src/app';
import type { Role } from '../src/types';

/** Elysia parses the URL quickly and needs a realistic host; `http://x` would not route. */
export const ORIGIN = 'http://localhost:3000';
export const PASSWORD = 'demo1234';
export const DEMO: Record<Role, string> = {
  engineer: 'somchai',
  warehouse: 'niran',
  office: 'ploy',
  admin: 'krit',
};

/** Empties every business table and restores the demo accounts and sample data. */
export function resetDatabase(): void {
  db.transaction(() => {
    for (const table of [
      'audit_log',
      'sessions',
      'requisitions',
      'tasks',
      'inventory_items',
      'projects',
      'users',
    ]) {
      db.query(`DELETE FROM ${table}`).run();
    }
  })();
  seedUsers();
  seedDemoData();
}

export interface ApiResponse<T = unknown> {
  status: number;
  body: T;
  headers: Headers;
}

// Bun 1.4 note: `toMatchObject` REPLACES a property that matched `expect.any` or
// `expect.stringMatching` with the matcher object, so reading it afterwards gives `{}`.
// Match such a property on its own (`expect(body.id).toMatch(...)`); `toEqual` is not affected.

/** A cookie jar around `app.handle`: logs in as a demo user and keeps the session cookie. */
export function client(app: App, baseHeaders: Record<string, string> = {}) {
  let cookie: string | null = null;

  const call = async <T = unknown>(
    method: string,
    path: string,
    body?: unknown,
    headers: Record<string, string> = {}
  ): Promise<ApiResponse<T>> => {
    const res = await app.handle(
      new Request(`${ORIGIN}${path}`, {
        method,
        headers: {
          ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
          ...(cookie ? { Cookie: cookie } : {}),
          ...baseHeaders,
          ...headers,
        },
        body: body !== undefined ? JSON.stringify(body) : undefined,
      })
    );
    const setCookie = res.headers.get('set-cookie');
    if (setCookie?.startsWith('erp_session=')) {
      cookie = setCookie.includes('Max-Age=0') ? null : (setCookie.split(';')[0] ?? null);
    }
    const text = await res.text();
    return { status: res.status, body: (text ? JSON.parse(text) : null) as T, headers: res.headers };
  };

  const login = async (username: string, password = PASSWORD) => {
    const response = await call('POST', '/api/auth/login', { username, password });
    expect(response.status).toBe(200);
    return response;
  };

  return { call, login, cookie: () => cookie };
}
