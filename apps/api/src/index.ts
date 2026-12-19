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
  rejectRequisition,
  updateProgress,
} from './store';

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

  // --- Projects ---
  .get('/api/projects', () => getProjects())
  .post(
    '/api/projects/:projectId/tasks',
    ({ params, body }) => addTask(params.projectId, body),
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
  .get('/api/inventory', () => getInventory())
  .post('/api/inventory', ({ body }) => addInventory(body), {
    body: t.Object({
      name: t.String({ minLength: 1 }),
      unit: t.String({ minLength: 1 }),
      stock: t.Integer({ minimum: 0 }),
      unitPrice: t.Number({ minimum: 1 }),
    }),
  })

  // --- Requisitions ---
  .get('/api/requisitions', () => getRequisitions())
  .post('/api/requisitions', ({ body }) => createRequisition(body), {
    body: t.Object({
      projectId: t.String(),
      taskId: t.String(),
      itemId: t.String(),
      qty: t.Integer({ minimum: 1 }),
    }),
  })
  .post('/api/requisitions/:id/approve', ({ params }) => approveRequisition(params.id), {
    params: t.Object({ id: t.String() }),
  })
  .post('/api/requisitions/:id/reject', ({ params }) => rejectRequisition(params.id), {
    params: t.Object({ id: t.String() }),
  })
  .post('/api/requisitions/:id/issue', ({ params }) => issueRequisition(params.id), {
    params: t.Object({ id: t.String() }),
  })

  // --- Tasks ---
  .patch('/api/tasks/:taskId/progress', ({ params, body }) => updateProgress(params.taskId, body.delta), {
    params: t.Object({ taskId: t.String() }),
    body: t.Object({ delta: t.Integer() }),
  })
  .listen({ port: Number(process.env.PORT ?? 3000), hostname: '0.0.0.0' });

console.log(`ERP API running at http://${app.server?.hostname}:${app.server?.port}`);
