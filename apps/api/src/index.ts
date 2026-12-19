import { cors } from '@elysiajs/cors';
import { Elysia, t } from 'elysia';
import {
  ApiError,
  addInventory,
  addTask,
  approveRequisition,
  createRequisition,
  getInventory,
  getProjects,
  getRequisitions,
  issueRequisition,
  login,
  logout,
  rejectRequisition,
  updateProgress,
  userForToken,
} from './store';
import type { AuthUser, Role } from './types';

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

const app = new Elysia()
  .use(cors())
  .onError(({ code, error, set }) => {
    if (error instanceof ApiError) {
      set.status = error.status;
      return { message: error.message };
    }
    if (code === 'VALIDATION') {
      set.status = 422;
      return {
        message: 'ข้อมูลไม่ถูกต้อง',
        details: error instanceof Error ? error.message : String(error),
      };
    }
    if (code === 'NOT_FOUND') {
      set.status = 404;
      return { message: 'ไม่พบ endpoint ที่ร้องขอ' };
    }
    set.status = 500;
    return {
      message: 'เกิดข้อผิดพลาดภายในระบบ',
      details: error instanceof Error ? error.message : String(error),
    };
  })
  .get('/health', () => ({ ok: true, service: 'erpkae-api' }))

  // --- Auth ---
  .post('/api/auth/login', ({ body }) => login(body.username, body.password), {
    body: t.Object({
      username: t.String({ minLength: 1 }),
      password: t.String({ minLength: 1 }),
    }),
  })
  .get('/api/auth/me', ({ headers }) => requireUser(headers))
  .post('/api/auth/logout', ({ headers }) => {
    const token = bearer(headers);
    if (token) logout(token);
    return { ok: true };
  })

  // --- Projects ---
  .get('/api/projects', ({ headers }) => {
    requireUser(headers);
    return getProjects();
  })
  .post(
    '/api/projects/:projectId/tasks',
    ({ headers, params, body }) => {
      requireRole(requireUser(headers), ['office']);
      return addTask(params.projectId, body);
    },
    {
      params: t.Object({ projectId: t.String() }),
      body: t.Object({
        name: t.String({ minLength: 1 }),
        budget: t.Number({ minimum: 1 }),
        durationDays: t.Optional(t.Integer({ minimum: 1, default: 15 })),
      }),
    }
  )

  // --- Inventory ---
  .get('/api/inventory', ({ headers }) => {
    const user = requireUser(headers);
    return getInventory().map((item) =>
      canSeePrice(user) ? item : { ...item, unitPrice: null }
    );
  })
  .post(
    '/api/inventory',
    ({ headers, body }) => {
      requireRole(requireUser(headers), ['office']);
      return addInventory(body);
    },
    {
      body: t.Object({
        name: t.String({ minLength: 1 }),
        unit: t.String({ minLength: 1 }),
        stock: t.Integer({ minimum: 0 }),
        unitPrice: t.Number({ minimum: 1 }),
      }),
    }
  )

  // --- Requisitions ---
  .get('/api/requisitions', ({ headers }) => {
    const user = requireUser(headers);
    return getRequisitions().map((req) =>
      canSeePrice(user) ? req : { ...req, snapshotPrice: null, totalCost: null }
    );
  })
  .post(
    '/api/requisitions',
    ({ headers, body }) => {
      requireRole(requireUser(headers), ['engineer']);
      return createRequisition(body);
    },
    {
      body: t.Object({
        projectId: t.String(),
        taskId: t.String(),
        itemId: t.String(),
        qty: t.Integer({ minimum: 1 }),
      }),
    }
  )
  .post(
    '/api/requisitions/:id/approve',
    ({ headers, params }) => {
      requireRole(requireUser(headers), ['admin']);
      return approveRequisition(params.id);
    },
    { params: t.Object({ id: t.String() }) }
  )
  .post(
    '/api/requisitions/:id/reject',
    ({ headers, params }) => {
      requireRole(requireUser(headers), ['admin']);
      return rejectRequisition(params.id);
    },
    { params: t.Object({ id: t.String() }) }
  )
  .post(
    '/api/requisitions/:id/issue',
    ({ headers, params }) => {
      requireRole(requireUser(headers), ['warehouse']);
      return issueRequisition(params.id);
    },
    { params: t.Object({ id: t.String() }) }
  )

  // --- Tasks ---
  .patch(
    '/api/tasks/:taskId/progress',
    ({ headers, params, body }) => {
      requireRole(requireUser(headers), ['engineer']);
      return updateProgress(params.taskId, body.delta);
    },
    {
      params: t.Object({ taskId: t.String() }),
      body: t.Object({ delta: t.Integer() }),
    }
  )
  .listen({ port: Number(process.env.PORT ?? 3000), hostname: '0.0.0.0' });

console.log(`ERP API running at http://${app.server?.hostname}:${app.server?.port}`);
