import { cors } from '@elysiajs/cors';
import { Elysia, t } from 'elysia';
import type { Context } from 'elysia';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isDemoDatabase } from './db';
import { AttemptLimiter } from './rateLimit';
import {
  ApiError,
  MAX_STOCK,
  addInventory,
  addTask,
  approveRequisition,
  changePassword,
  createProject,
  createRequisition,
  createUser,
  getInventory,
  getProjects,
  getRequisitionById,
  issueRequisition,
  listAudit,
  listRequisitions,
  listUsers,
  login,
  logout,
  receiveInventory,
  rejectRequisition,
  setInventoryPrice,
  setUserActive,
  setUserPassword,
  updateProgress,
  userForToken,
} from './store';
import type {
  AuditQuery,
  AuthUser,
  HealthInfo,
  InventoryItem,
  Project,
  Requisition,
  RequisitionListQuery,
  Role,
  Task,
} from './types';

const MAX_NAME = 200;
const MAX_UNIT = 50;
const MAX_SATANG = 100_000_000_000_000;
const MAX_QTY = 1_000_000;
const MAX_SEARCH = 100;
/** Every endpoint accepts small JSON objects; 64 KiB is far above the largest legitimate body. */
const MAX_BODY_BYTES = 64 * 1024;
/** At least one non-blank character: a name made only of spaces is not a name. */
const NON_BLANK = { minLength: 1, pattern: '\\S' } as const;

const { version } = JSON.parse(readFileSync(join(import.meta.dir, '..', 'package.json'), 'utf8')) as {
  version: string;
};

const DEFAULT_WEB_ORIGINS = ['http://localhost:5173', 'http://127.0.0.1:5173'];

/** Cross-origin origins the web app may be served from (comma-separated `WEB_ORIGIN`). */
const webOrigins = (): string[] =>
  (process.env.WEB_ORIGIN ?? DEFAULT_WEB_ORIGINS.join(','))
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

// --- Session ---
// The web console relies on an HttpOnly cookie, so no script (or XSS) can read the session.
// `Authorization: Bearer` is still accepted for non-browser clients such as the future mobile app.
const SESSION_COOKIE = 'erp_session';
const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;

// Secure only in production: browsers refuse Secure cookies on plain http during development.
const secureFlag = (): string => (process.env.NODE_ENV === 'production' ? '; Secure' : '');

const sessionCookie = (token: string): string =>
  `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_TTL_SECONDS}${secureFlag()}`;

const clearedCookie = (): string =>
  `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secureFlag()}`;

const cookieToken = (cookie: string | undefined): string | null => {
  if (!cookie) return null;
  for (const part of cookie.split(';')) {
    const [name, ...rest] = part.trim().split('=');
    if (name === SESSION_COOKIE) return rest.join('=') || null;
  }
  return null;
};

type Headers = Record<string, string | undefined>;

const bearer = (headers: Headers): string | null => {
  const raw = headers.authorization;
  return raw?.startsWith('Bearer ') ? raw.slice(7) : null;
};

const sessionToken = (headers: Headers): string | null => bearer(headers) ?? cookieToken(headers.cookie);

const sessionUser = (headers: Headers): AuthUser | null => {
  const token = sessionToken(headers);
  return token ? userForToken(token) : null;
};

const requireUser = (headers: Headers): AuthUser => {
  const user = sessionUser(headers);
  if (!user) throw new ApiError(401, 'กรุณาเข้าสู่ระบบ');
  return user;
};

const requireRole = (user: AuthUser, roles: Role[]): void => {
  if (!roles.includes(user.role)) throw new ApiError(403, 'ไม่มีสิทธิ์ดำเนินการนี้');
};

/** Cost and price fields are only returned to roles that may see them. */
const canSeePrice = (user: AuthUser) => user.role === 'office' || user.role === 'admin';

const withVisiblePrice = (user: AuthUser, item: InventoryItem): InventoryItem =>
  canSeePrice(user) ? item : { ...item, unitPriceSatang: null };

const withVisibleReq = (user: AuthUser, req: Requisition): Requisition =>
  canSeePrice(user)
    ? req
    : { ...req, snapshotPriceSatang: null, totalCostSatang: null, itemUnitPriceSatang: null };

const withVisibleTask = (user: AuthUser, task: Task): Task =>
  canSeePrice(user) ? task : { ...task, budgetSatang: null, actualCostSatang: null };

const withVisibleProject = (user: AuthUser, project: Project): Project => ({
  ...project,
  tasks: project.tasks.map((task) => withVisibleTask(user, task)),
});

type IpSource = { requestIP(req: Request): { address: string } | null } | null | undefined;

/**
 * The real client IP. Behind Cloudflare Tunnel or a reverse proxy every socket comes from the
 * proxy, so the forwarded header is the only usable address. Those headers are trusted only when
 * `TRUST_PROXY=true` is set explicitly (production compose does this), because the API must never
 * be reachable directly: otherwise a caller could pick its own rate-limit bucket. Without it the
 * socket address is used, which cannot be spoofed.
 */
const clientIp = (request: Request, server: IpSource, trustProxy: boolean): string => {
  if (trustProxy) {
    const cf = request.headers.get('cf-connecting-ip');
    if (cf) return cf.trim();
    const forwarded = request.headers.get('x-forwarded-for');
    if (forwarded) return forwarded.split(',')[0]!.trim();
  }
  return server?.requestIP(request)?.address ?? 'unknown';
};

// --- Schemas ---
const ROLE_SCHEMA = t.Union([
  t.Literal('engineer'),
  t.Literal('warehouse'),
  t.Literal('office'),
  t.Literal('admin'),
]);

const REQUISITION_LIST_QUERY = t.Object({
  projectId: t.Optional(t.String({ maxLength: 100 })),
  status: t.Optional(
    t.Union([
      t.Literal('all'),
      t.Literal('open'),
      t.Literal('closed'),
      t.Literal('pending_admin'),
      t.Literal('pending_warehouse'),
      t.Literal('approved'),
      t.Literal('rejected'),
    ])
  ),
  q: t.Optional(t.String({ maxLength: MAX_SEARCH })),
  limit: t.Optional(t.Numeric({ minimum: 1, maximum: 200 })),
  offset: t.Optional(t.Numeric({ minimum: 0, maximum: 1_000_000_000 })),
});

const AUDIT_QUERY = t.Object({
  entityType: t.Optional(t.String({ maxLength: 50 })),
  entityId: t.Optional(t.String({ maxLength: 100 })),
  limit: t.Optional(t.Numeric({ minimum: 1, maximum: 500 })),
});

const ID_PARAMS = t.Object({ id: t.String({ maxLength: 100 }) });

// --- Request logging ---
interface RequestState {
  requestId: string;
  startedAt: number;
}

const REQUEST_ID_PATTERN = /^[A-Za-z0-9-]{8,64}$/;

/** Accept a caller's request id only in a safe shape, so logs cannot be polluted through it. */
const requestIdFor = (request: Request): string => {
  const header = request.headers.get('x-request-id');
  return header && REQUEST_ID_PATTERN.test(header) ? header : randomUUID();
};

const log = (fields: Record<string, unknown>) => console.log(JSON.stringify(fields));

/**
 * Builds the HTTP app. Each call gets its own login limiters, so tests and the server never share state.
 * `now` is injectable so a test can move the clock past the login window. `trustProxy` defaults to
 * the `TRUST_PROXY=true` environment switch (see `clientIp`).
 */
export function createApp({
  now = () => Date.now(),
  trustProxy = process.env.TRUST_PROXY === 'true',
}: { now?: () => number; trustProxy?: boolean } = {}) {
  // Failed-attempt throttling: login per IP / per IP+username, and current-password guesses per user.
  const LOGIN_WINDOW_MS = 15 * 60 * 1000;
  const loginIpLimiter = new AttemptLimiter(30, LOGIN_WINDOW_MS);
  const loginUserLimiter = new AttemptLimiter(10, LOGIN_WINDOW_MS);
  const passwordLimiter = new AttemptLimiter(5, LOGIN_WINDOW_MS);
  const requestStates = new WeakMap<object, RequestState>();
  const allowedOrigins = webOrigins();

  const requestId = (request: object) => requestStates.get(request)?.requestId ?? randomUUID();

  // Headers for every response. The success hook and the error hook each skip the other's
  // requests, so both must call this; `mapResponse` cannot be used for it because Elysia's
  // error path replaces the response body with whatever that hook returns.
  const finalizeResponse = (set: Context['set'], path: string, request: Request): string => {
    const id = requestId(request);
    set.headers['x-request-id'] = id;
    set.headers['x-content-type-options'] = 'nosniff';
    // The API only serves JSON to the web app: never framed, never a referrer, no browser features.
    set.headers['x-frame-options'] = 'DENY';
    set.headers['referrer-policy'] = 'no-referrer';
    set.headers['permissions-policy'] = 'camera=(), microphone=(), geolocation=()';
    // JSON API: nothing may be loaded or framed if a browser ever opens a response directly.
    set.headers['content-security-policy'] = "default-src 'none'; frame-ancestors 'none'";
    set.headers['x-permitted-cross-domain-policies'] = 'none';
    if (process.env.NODE_ENV === 'production') {
      set.headers['strict-transport-security'] = 'max-age=31536000';
    }
    // Authenticated data must never be cached by a browser or intermediary.
    if (path.startsWith('/api')) set.headers['cache-control'] = 'no-store';
    return id;
  };

  return (
    // `maxRequestBodySize` caps streamed/chunked bodies at the Bun server level; the Content-Length
    // check in `onRequest` below rejects declared oversized bodies before they are read (and is
    // testable through `app.handle`).
    new Elysia({ serve: { maxRequestBodySize: MAX_BODY_BYTES } })
      .use(
        cors({
          origin: allowedOrigins,
          // The session cookie is sent cross-origin in production (app.example.com -> api.example.com).
          credentials: true,
          methods: ['GET', 'POST', 'PATCH', 'OPTIONS'],
          allowedHeaders: ['Content-Type', 'Authorization'],
          // What the web app reads back: the request id to report, and the wait after too many logins.
          exposeHeaders: ['x-request-id', 'retry-after'],
          maxAge: 600,
        })
      )
      .onRequest(({ request }) => {
        requestStates.set(request, { requestId: requestIdFor(request), startedAt: performance.now() });

        const declaredLength = Number(request.headers.get('content-length'));
        if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
          throw new ApiError(413, 'ข้อมูลมีขนาดใหญ่เกินไป');
        }

        // State-changing requests must come from the web app itself (defense in depth on top of SameSite=Lax).
        if (request.method !== 'GET' && request.method !== 'HEAD' && request.method !== 'OPTIONS') {
          const origin = request.headers.get('origin');
          if (origin && !allowedOrigins.includes(origin)) {
            throw new ApiError(403, 'คำขอมาจากแหล่งที่ไม่ได้รับอนุญาต');
          }
        }
      })
      .onAfterHandle(({ request, set, path }) => {
        finalizeResponse(set, path, request);
      })
      .onAfterResponse(({ request, set, path }) => {
        if (path === '/health') return;
        const state = requestStates.get(request);
        log({
          level: 'info',
          requestId: requestId(request),
          method: request.method,
          path,
          status: set.status ?? 200,
          ms: state ? Math.round((performance.now() - state.startedAt) * 10) / 10 : null,
        });
      })
      .onError(({ code, error, set, request, path }) => {
        const id = finalizeResponse(set, path, request);
        if (error instanceof ApiError) {
          set.status = error.status;
          return { message: error.message };
        }
        if (code === 'VALIDATION' || code === 'PARSE') {
          set.status = code === 'VALIDATION' ? 422 : 400;
          return { message: 'ข้อมูลไม่ถูกต้อง' };
        }
        if (code === 'NOT_FOUND') {
          set.status = 404;
          return { message: 'ไม่พบ endpoint ที่ร้องขอ' };
        }
        // Log internals server-side only; the client gets an id it can report.
        console.error(
          JSON.stringify({
            level: 'error',
            requestId: id,
            method: request.method,
            path,
            code,
            message: error instanceof Error ? error.message : String(error),
            stack: error instanceof Error ? error.stack : undefined,
          })
        );
        set.status = 500;
        return { message: 'เกิดข้อผิดพลาดภายในระบบ', requestId: id };
      })
      .get(
        '/health',
        (): HealthInfo => ({
          ok: true,
          service: 'erpkae-api',
          version,
          commit: process.env.APP_COMMIT ?? null,
          demo: isDemoDatabase(),
        })
      )

      // --- Auth ---
      .post(
        '/api/auth/login',
        async ({ body, request, server, set }) => {
          const ip = clientIp(request, server, trustProxy);
          const userKey = `${ip}|${body.username.toLowerCase()}`;
          const retryAfter =
            loginIpLimiter.retryAfterSeconds(ip, now()) ??
            loginUserLimiter.retryAfterSeconds(userKey, now());
          if (retryAfter !== null) {
            set.headers['retry-after'] = String(retryAfter);
            throw new ApiError(429, `ลองเข้าสู่ระบบบ่อยเกินไป กรุณาลองใหม่ใน ${retryAfter} วินาที`);
          }
          try {
            const result = await login(body.username, body.password);
            loginUserLimiter.reset(userKey);
            // The token goes into an HttpOnly cookie only; it is never part of the response body.
            set.headers['Set-Cookie'] = sessionCookie(result.token);
            return { user: result.user };
          } catch (error) {
            loginIpLimiter.fail(ip, now());
            loginUserLimiter.fail(userKey, now());
            throw error;
          }
        },
        {
          body: t.Object({
            username: t.String({ minLength: 1, maxLength: 100 }),
            password: t.String({ minLength: 1, maxLength: 200 }),
          }),
        }
      )
      .get('/api/auth/me', ({ headers }) => requireUser(headers))
      .post('/api/auth/logout', ({ headers, set }) => {
        const token = sessionToken(headers);
        if (token) logout(token);
        set.headers['Set-Cookie'] = clearedCookie();
        return { ok: true };
      })
      .post(
        '/api/auth/password',
        async ({ headers, body, set }) => {
          const token = sessionToken(headers);
          if (!token) throw new ApiError(401, 'กรุณาเข้าสู่ระบบ');
          const user = requireUser(headers);
          const retryAfter = passwordLimiter.retryAfterSeconds(user.id, now());
          if (retryAfter !== null) {
            set.headers['retry-after'] = String(retryAfter);
            throw new ApiError(429, `ลองรหัสผ่านบ่อยเกินไป กรุณาลองใหม่ใน ${retryAfter} วินาที`);
          }
          try {
            await changePassword(user, token, body.currentPassword, body.newPassword);
            passwordLimiter.reset(user.id);
            return { ok: true };
          } catch (error) {
            // Only wrong current-password guesses count; a weak new password or session error does not.
            if (error instanceof ApiError && error.code === 'INVALID_CURRENT_PASSWORD') {
              passwordLimiter.fail(user.id, now());
            }
            throw error;
          }
        },
        {
          body: t.Object({
            currentPassword: t.String({ minLength: 1, maxLength: 200 }),
            newPassword: t.String({ minLength: 8, maxLength: 200 }),
          }),
        }
      )

      // --- Accounts (admin) ---
      .get('/api/users', ({ headers }) => {
        requireRole(requireUser(headers), ['admin']);
        return listUsers();
      })
      .post(
        '/api/users',
        ({ headers, body }) => {
          const user = requireUser(headers);
          requireRole(user, ['admin']);
          return createUser(body, user);
        },
        {
          body: t.Object({
            username: t.String({ pattern: '^[a-zA-Z0-9._-]{3,32}$' }),
            name: t.String({ ...NON_BLANK, maxLength: MAX_NAME }),
            role: ROLE_SCHEMA,
            password: t.String({ minLength: 8, maxLength: 200 }),
          }),
        }
      )
      .patch(
        '/api/users/:id/password',
        ({ headers, params, body }) => {
          const user = requireUser(headers);
          requireRole(user, ['admin']);
          return setUserPassword(params.id, body.newPassword, user);
        },
        { params: ID_PARAMS, body: t.Object({ newPassword: t.String({ minLength: 8, maxLength: 200 }) }) }
      )
      .patch(
        '/api/users/:id',
        ({ headers, params, body }) => {
          const user = requireUser(headers);
          requireRole(user, ['admin']);
          return setUserActive(params.id, body.active, user);
        },
        { params: ID_PARAMS, body: t.Object({ active: t.Boolean() }) }
      )

      // --- Projects ---
      .get('/api/projects', ({ headers }) => {
        const user = requireUser(headers);
        return getProjects().map((project) => withVisibleProject(user, project));
      })
      .post(
        '/api/projects',
        ({ headers, body }) => {
          const user = requireUser(headers);
          requireRole(user, ['office']);
          return withVisibleProject(user, createProject(body, user));
        },
        { body: t.Object({ name: t.String({ ...NON_BLANK, maxLength: MAX_NAME }) }) }
      )
      .post(
        '/api/projects/:projectId/tasks',
        ({ headers, params, body }) => {
          const user = requireUser(headers);
          requireRole(user, ['office']);
          return addTask(params.projectId, body, user);
        },
        {
          params: t.Object({ projectId: t.String({ maxLength: 100 }) }),
          body: t.Object({
            name: t.String({ ...NON_BLANK, maxLength: MAX_NAME }),
            // Money is sent and returned in integer satang (1 baht = 100 satang).
            budgetSatang: t.Integer({ minimum: 1, maximum: MAX_SATANG }),
            durationDays: t.Optional(t.Integer({ minimum: 1, maximum: 3650, default: 15 })),
          }),
        }
      )

      // --- Inventory ---
      .get('/api/inventory', ({ headers }) => {
        const user = requireUser(headers);
        return getInventory().map((item) => withVisiblePrice(user, item));
      })
      .post(
        '/api/inventory',
        ({ headers, body }) => {
          const user = requireUser(headers);
          requireRole(user, ['office', 'warehouse']);
          if (user.role === 'office') {
            if (body.unitPriceSatang === undefined) throw new ApiError(400, 'กรุณาระบุราคาต่อหน่วย');
            return addInventory(
              {
                name: body.name,
                unit: body.unit,
                stock: body.stock,
                unitPriceSatang: body.unitPriceSatang,
              },
              user
            );
          }
          // Warehouse adds new material without price; office sets the price later.
          return withVisiblePrice(
            user,
            addInventory(
              { name: body.name, unit: body.unit, stock: body.stock, unitPriceSatang: 0 },
              user
            )
          );
        },
        {
          body: t.Object({
            name: t.String({ ...NON_BLANK, maxLength: MAX_NAME }),
            unit: t.String({ ...NON_BLANK, maxLength: MAX_UNIT }),
            stock: t.Integer({ minimum: 0, maximum: MAX_STOCK }),
            unitPriceSatang: t.Optional(t.Integer({ minimum: 1, maximum: MAX_SATANG })),
          }),
        }
      )
      .post(
        '/api/inventory/:id/receive',
        ({ headers, params, body }) => {
          const user = requireUser(headers);
          requireRole(user, ['warehouse']);
          return withVisiblePrice(user, receiveInventory(params.id, body.qty, user));
        },
        {
          params: ID_PARAMS,
          body: t.Object({ qty: t.Integer({ minimum: 1, maximum: MAX_QTY }) }),
        }
      )
      .patch(
        '/api/inventory/:id/price',
        ({ headers, params, body }) => {
          const user = requireUser(headers);
          requireRole(user, ['office']);
          return setInventoryPrice(params.id, body.unitPriceSatang, user);
        },
        {
          params: ID_PARAMS,
          body: t.Object({ unitPriceSatang: t.Integer({ minimum: 1, maximum: MAX_SATANG }) }),
        }
      )

      // --- Requisitions ---
      .get('/api/requisitions', ({ headers, query }) => {
        const user = requireUser(headers);
        const page = listRequisitions(query as RequisitionListQuery);
        return { ...page, items: page.items.map((req) => withVisibleReq(user, req)) };
      }, { query: REQUISITION_LIST_QUERY })
      .get(
        '/api/requisitions/:id',
        ({ headers, params }) => withVisibleReq(requireUser(headers), getRequisitionById(params.id)),
        { params: ID_PARAMS }
      )
      .post(
        '/api/requisitions',
        ({ headers, body }) => {
          const user = requireUser(headers);
          requireRole(user, ['engineer']);
          return withVisibleReq(user, createRequisition(body, user));
        },
        {
          body: t.Object({
            projectId: t.String({ maxLength: 100 }),
            taskId: t.String({ maxLength: 100 }),
            itemId: t.String({ maxLength: 100 }),
            qty: t.Integer({ minimum: 1, maximum: MAX_QTY }),
          }),
        }
      )
      .post(
        '/api/requisitions/:id/approve',
        ({ headers, params }) => {
          const user = requireUser(headers);
          requireRole(user, ['admin']);
          return withVisibleReq(user, approveRequisition(params.id, user));
        },
        { params: ID_PARAMS }
      )
      .post(
        '/api/requisitions/:id/reject',
        ({ headers, params }) => {
          const user = requireUser(headers);
          requireRole(user, ['admin']);
          return withVisibleReq(user, rejectRequisition(params.id, user));
        },
        { params: ID_PARAMS }
      )
      .post(
        '/api/requisitions/:id/issue',
        ({ headers, params }) => {
          const user = requireUser(headers);
          requireRole(user, ['warehouse']);
          return withVisibleReq(user, issueRequisition(params.id, user));
        },
        { params: ID_PARAMS }
      )

      // --- Tasks ---
      .patch(
        '/api/tasks/:taskId/progress',
        ({ headers, params, body }) => {
          const user = requireUser(headers);
          requireRole(user, ['engineer']);
          return withVisibleTask(user, updateProgress(params.taskId, body.delta, user));
        },
        {
          params: t.Object({ taskId: t.String({ maxLength: 100 }) }),
          body: t.Object({ delta: t.Integer({ minimum: -100, maximum: 100 }) }),
        }
      )

      // --- Audit trail (admin, office) ---
      .get('/api/audit', ({ headers, query }) => {
        requireRole(requireUser(headers), ['admin', 'office']);
        return listAudit(query as AuditQuery);
      }, { query: AUDIT_QUERY })
  );
}

export type App = ReturnType<typeof createApp>;
