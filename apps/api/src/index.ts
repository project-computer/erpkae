import { cors } from '@elysiajs/cors';
import { Elysia, t } from 'elysia';
import { AttemptLimiter } from './rateLimit';
import {
  ApiError,
  addInventory,
  addTask,
  approveRequisition,
  changePassword,
  createRequisition,
  getInventory,
  getProjects,
  getRequisitions,
  issueRequisition,
  login,
  logout,
  receiveInventory,
  rejectRequisition,
  setInventoryPrice,
  updateProgress,
  userForToken,
} from './store';
import type { AuthUser, InventoryItem, Project, Requisition, Role, Task } from './types';

const MAX_NAME = 200;
const MAX_UNIT = 50;
const MAX_MONEY = 1_000_000_000_000;
const MAX_STOCK = 1_000_000_000;
const MAX_QTY = 1_000_000;

const bearer = (headers: Record<string, string | undefined>): string | null => {
  const raw = headers.authorization;
  return raw?.startsWith('Bearer ') ? raw.slice(7) : null;
};

const requireUser = (headers: Record<string, string | undefined>): AuthUser => {
  const token = bearer(headers);
  const user = token ? userForToken(token) : null;
  if (!user) throw new ApiError(401, 'กรุณาเข้าสู่ระบบ');
  return user;
};

const requireRole = (user: AuthUser, roles: Role[]): void => {
  if (!roles.includes(user.role)) throw new ApiError(403, 'ไม่มีสิทธิ์ดำเนินการนี้');
};

/** Cost and price fields are only returned to roles that may see them. */
const canSeePrice = (user: AuthUser) => user.role === 'office' || user.role === 'admin';

const withVisiblePrice = (user: AuthUser, item: InventoryItem): InventoryItem =>
  canSeePrice(user) ? item : { ...item, unitPrice: null };

const withVisibleReq = (user: AuthUser, req: Requisition): Requisition =>
  canSeePrice(user) ? req : { ...req, snapshotPrice: null, totalCost: null };

const withVisibleTask = (user: AuthUser, task: Task): Task =>
  canSeePrice(user) ? task : { ...task, budget: null, actualCost: null };

const withVisibleProject = (user: AuthUser, project: Project): Project => ({
  ...project,
  tasks: project.tasks.map((task) => withVisibleTask(user, task)),
});

// Login throttling: per client IP and per IP+username (failed attempts only).
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const loginIpLimiter = new AttemptLimiter(30, LOGIN_WINDOW_MS);
const loginUserLimiter = new AttemptLimiter(10, LOGIN_WINDOW_MS);

const allowedOrigins = (process.env.WEB_ORIGIN ?? 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const app = new Elysia()
  .use(
    cors({
      origin: allowedOrigins,
      methods: ['GET', 'POST', 'PATCH', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      maxAge: 600,
    })
  )
  .onError(({ code, error, set }) => {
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
    // Log internals server-side only; never send internal error details to clients.
    console.error('[api] unhandled error', { code, error });
    set.status = 500;
    return { message: 'เกิดข้อผิดพลาดภายในระบบ' };
  })
  .get('/health', () => ({ ok: true, service: 'erpkae-api' }))

  // --- Auth ---
  .post(
    '/api/auth/login',
    async ({ body, request, server }) => {
      const ip = server?.requestIP(request)?.address ?? 'unknown';
      const userKey = `${ip}|${body.username.toLowerCase()}`;
      const retryAfter =
        loginIpLimiter.retryAfterSeconds(ip) ?? loginUserLimiter.retryAfterSeconds(userKey);
      if (retryAfter !== null) {
        throw new ApiError(429, `ลองเข้าสู่ระบบบ่อยเกินไป กรุณาลองใหม่ใน ${retryAfter} วินาที`);
      }
      try {
        const result = await login(body.username, body.password);
        loginUserLimiter.reset(userKey);
        return result;
      } catch (error) {
        loginIpLimiter.fail(ip);
        loginUserLimiter.fail(userKey);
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
  .post('/api/auth/logout', ({ headers }) => {
    const token = bearer(headers);
    if (token) logout(token);
    return { ok: true };
  })
  .post(
    '/api/auth/password',
    async ({ headers, body }) => {
      const user = requireUser(headers);
      const token = bearer(headers);
      if (!token) throw new ApiError(401, 'กรุณาเข้าสู่ระบบ');
      await changePassword(user, token, body.currentPassword, body.newPassword);
      return { ok: true };
    },
    {
      body: t.Object({
        currentPassword: t.String({ minLength: 1, maxLength: 200 }),
        newPassword: t.String({ minLength: 8, maxLength: 200 }),
      }),
    }
  )

  // --- Projects ---
  .get('/api/projects', ({ headers }) => {
    const user = requireUser(headers);
    return getProjects().map((project) => withVisibleProject(user, project));
  })
  .post(
    '/api/projects/:projectId/tasks',
    ({ headers, params, body }) => {
      requireRole(requireUser(headers), ['office']);
      return addTask(params.projectId, body);
    },
    {
      params: t.Object({ projectId: t.String({ maxLength: 100 }) }),
      body: t.Object({
        name: t.String({ minLength: 1, maxLength: MAX_NAME }),
        budget: t.Integer({ minimum: 1, maximum: MAX_MONEY }),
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
        if (body.unitPrice === undefined) throw new ApiError(400, 'กรุณาระบุราคาต่อหน่วย');
        return addInventory({
          name: body.name,
          unit: body.unit,
          stock: body.stock,
          unitPrice: body.unitPrice,
        });
      }
      // Warehouse adds new material without price; office sets the price later.
      return withVisiblePrice(
        user,
        addInventory({ name: body.name, unit: body.unit, stock: body.stock, unitPrice: 0 })
      );
    },
    {
      body: t.Object({
        name: t.String({ minLength: 1, maxLength: MAX_NAME }),
        unit: t.String({ minLength: 1, maxLength: MAX_UNIT }),
        stock: t.Integer({ minimum: 0, maximum: MAX_STOCK }),
        unitPrice: t.Optional(t.Integer({ minimum: 1, maximum: MAX_MONEY })),
      }),
    }
  )
  .post(
    '/api/inventory/:id/receive',
    ({ headers, params, body }) => {
      const user = requireUser(headers);
      requireRole(user, ['warehouse']);
      return withVisiblePrice(user, receiveInventory(params.id, body.qty));
    },
    {
      params: t.Object({ id: t.String({ maxLength: 100 }) }),
      body: t.Object({ qty: t.Integer({ minimum: 1, maximum: MAX_QTY }) }),
    }
  )
  .patch(
    '/api/inventory/:id/price',
    ({ headers, params, body }) => {
      requireRole(requireUser(headers), ['office']);
      return setInventoryPrice(params.id, body.unitPrice);
    },
    {
      params: t.Object({ id: t.String({ maxLength: 100 }) }),
      body: t.Object({ unitPrice: t.Integer({ minimum: 1, maximum: MAX_MONEY }) }),
    }
  )

  // --- Requisitions ---
  .get('/api/requisitions', ({ headers }) => {
    const user = requireUser(headers);
    return getRequisitions().map((req) => withVisibleReq(user, req));
  })
  .post(
    '/api/requisitions',
    ({ headers, body }) => {
      const user = requireUser(headers);
      requireRole(user, ['engineer']);
      return withVisibleReq(user, createRequisition(body));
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
      return withVisibleReq(user, approveRequisition(params.id));
    },
    { params: t.Object({ id: t.String({ maxLength: 100 }) }) }
  )
  .post(
    '/api/requisitions/:id/reject',
    ({ headers, params }) => {
      const user = requireUser(headers);
      requireRole(user, ['admin']);
      return withVisibleReq(user, rejectRequisition(params.id));
    },
    { params: t.Object({ id: t.String({ maxLength: 100 }) }) }
  )
  .post(
    '/api/requisitions/:id/issue',
    ({ headers, params }) => {
      const user = requireUser(headers);
      requireRole(user, ['warehouse']);
      return withVisibleReq(user, issueRequisition(params.id));
    },
    { params: t.Object({ id: t.String({ maxLength: 100 }) }) }
  )

  // --- Tasks ---
  .patch(
    '/api/tasks/:taskId/progress',
    ({ headers, params, body }) => {
      const user = requireUser(headers);
      requireRole(user, ['engineer']);
      return withVisibleTask(user, updateProgress(params.taskId, body.delta));
    },
    {
      params: t.Object({ taskId: t.String({ maxLength: 100 }) }),
      body: t.Object({ delta: t.Integer({ minimum: -100, maximum: 100 }) }),
    }
  )
  .listen({ port: Number(process.env.PORT ?? 3000), hostname: process.env.HOST ?? '127.0.0.1' });

console.log(`ERP API running at http://${app.server?.hostname}:${app.server?.port}`);
