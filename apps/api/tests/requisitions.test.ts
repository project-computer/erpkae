import { beforeEach, describe, expect, test } from 'bun:test';
import { db } from '../src/db';
import { createApp, type App } from '../src/app';
import type { AuditPage, Requisition } from '../src/types';
import { client, DEMO, resetDatabase } from './helpers';

const CREATE = '/api/requisitions';

/** Task t1 (foundation): budget 400,000 baht (40,000,000 satang), already spent 385,000, so 15,000 is left. */
const foundationRequest = (qty: number) => ({ projectId: 'p1', taskId: 't1', itemId: 'i1', qty });

const stock = (id = 'i1') => (db.query('SELECT stock FROM inventory_items WHERE id = ?').get(id) as { stock: number }).stock;
const task = (id: string) =>
  db.query('SELECT actual_cost_satang, progress FROM tasks WHERE id = ?').get(id) as { actual_cost_satang: number; progress: number };

const as = async (app: App, username: string) => {
  const api = client(app);
  await api.login(username);
  return api;
};

describe('creating a requisition', () => {
  let app: App;
  beforeEach(() => {
    resetDatabase();
    app = createApp();
  });

  test('only engineers create them', async () => {
    expect((await client(app).call('POST', CREATE, foundationRequest(1))).status).toBe(401);
    for (const username of [DEMO.warehouse, DEMO.office, DEMO.admin]) {
      expect((await (await as(app, username)).call('POST', CREATE, foundationRequest(1))).status).toBe(403);
    }

    const engineer = await as(app, DEMO.engineer);
    const response = await engineer.call<Requisition>('POST', CREATE, foundationRequest(2));
    expect(response.status).toBe(200);
    expect(response.body.id).toMatch(/^r_[0-9a-f-]{36}$/);
    expect(response.body).toMatchObject({
      projectId: 'p1',
      taskId: 't1',
      taskName: '1. งานฐานราก',
      itemId: 'i1',
      itemName: 'ปูนซีเมนต์ปอร์ตแลนด์',
      unit: 'ถุง',
      qty: 2,
      status: 'pending_warehouse',
      createdByName: 'สมชาย กิตติพงษ์',
    });
    // Engineers do not get to see cost.
    expect(response.body.snapshotPriceSatang).toBeNull();
    expect(response.body.itemStock).toBe(240);
  });

  test('a fractional unit price keeps its satang in the snapshot and the total', async () => {
    // 152.50 baht per bag: the old whole-baht column could not hold this.
    db.query("UPDATE inventory_items SET unit_price_satang = 15250 WHERE id = 'i1'").run();
    const engineer = await as(app, DEMO.engineer);
    const created = await engineer.call<Requisition>('POST', CREATE, foundationRequest(3));
    expect(created.status).toBe(200);

    const admin = await as(app, DEMO.admin);
    const stored = (await admin.call<Requisition>('GET', `/api/requisitions/${created.body.id}`)).body;
    expect(stored.snapshotPriceSatang).toBe(15_250);
    expect(stored.totalCostSatang).toBe(45_750);
    expect(stored.status).toBe('pending_warehouse');
  });

  test('the quantity must be a whole number of at least 1', async () => {
    const engineer = await as(app, DEMO.engineer);
    for (const qty of [0, -1, 1.5, 1_000_001]) {
      expect((await engineer.call('POST', CREATE, foundationRequest(qty))).status).toBe(422);
    }
    expect((await engineer.call('POST', CREATE, { ...foundationRequest(1), itemId: undefined })).status).toBe(422);
    expect((db.query('SELECT COUNT(*) AS count FROM requisitions').get() as { count: number }).count).toBe(1);
  });

  test('the project, the task in that project, and the material must exist', async () => {
    const engineer = await as(app, DEMO.engineer);
    const cases: Array<[object, string]> = [
      [{ ...foundationRequest(1), projectId: 'p404' }, 'ไม่พบโครงการ'],
      [{ ...foundationRequest(1), taskId: 't404' }, 'ไม่พบหมวดงาน'],
      [{ ...foundationRequest(1), itemId: 'i404' }, 'ไม่พบวัสดุ'],
    ];
    for (const [body, message] of cases) {
      const response = await engineer.call('POST', CREATE, body);
      expect(response.status).toBe(404);
      expect(response.body).toEqual({ message });
    }
  });

  test('a material without a price cannot be requested until office sets one', async () => {
    db.query("INSERT INTO inventory_items (id, sku, name, unit, stock, unit_price_satang) VALUES ('i9', 'MAT-900', 'ไม้แปรรูป', 'แผ่น', 50, 0)").run();
    const engineer = await as(app, DEMO.engineer);

    const response = await engineer.call('POST', CREATE, { ...foundationRequest(1), itemId: 'i9' });
    expect(response.status).toBe(409);
    expect(response.body).toEqual({ message: 'วัสดุนี้ยังไม่กำหนดราคา' });
  });

  test('a line total beyond exact integer range is refused instead of overflowing', async () => {
    // Largest allowed unit price (1e14 satang) times 1000 would be 1e17: outside Number.MAX_SAFE_INTEGER.
    db.query("UPDATE inventory_items SET unit_price_satang = 100000000000000, stock = 5000 WHERE id = 'i1'").run();
    const engineer = await as(app, DEMO.engineer);
    const response = await engineer.call('POST', CREATE, foundationRequest(1000));

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ message: 'มูลค่ารวมของใบเบิกเกินขีดจำกัดที่ระบบรองรับ' });
    expect(db.query('SELECT COUNT(*) AS count FROM requisitions').get()).toEqual({ count: 1 });
  });

  test('more than the stock on hand is refused, and nothing is reserved', async () => {
    const engineer = await as(app, DEMO.engineer);
    const response = await engineer.call('POST', CREATE, foundationRequest(241));

    expect(response.status).toBe(409);
    expect(response.body).toEqual({ message: 'สต็อกไม่พอ คงเหลือเพียง 240 ถุง' });
    expect(stock()).toBe(240);
    // Only the demo row exists; nothing was reserved.
    expect(db.query('SELECT COUNT(*) AS count FROM requisitions').get()).toEqual({ count: 1 });
  });

  test('within the remaining budget the warehouse may issue; over it, admin must approve first', async () => {
    const engineer = await as(app, DEMO.engineer);

    // 100 bags = 15,000, exactly the remaining budget of t1.
    const within = await engineer.call<Requisition>('POST', CREATE, foundationRequest(100));
    expect(within.status).toBe(200);
    expect(within.body.status).toBe('pending_warehouse');
    expect(within.body.totalCostSatang).toBeNull();

    // The first request is still open and counts against the task budget.
    const second = await engineer.call<Requisition>('POST', CREATE, foundationRequest(1));
    expect(second.body.status).toBe('pending_admin');

    // Another task is unaffected.
    const other = await engineer.call<Requisition>('POST', CREATE, { ...foundationRequest(1), taskId: 't3' });
    expect(other.body.status).toBe('pending_warehouse');
  });
});

describe('approving and rejecting (admin)', () => {
  let app: App;
  beforeEach(() => {
    resetDatabase();
    app = createApp();
  });

  const overBudget = async () => {
    const engineer = await as(app, DEMO.engineer);
    const created = await engineer.call<Requisition>('POST', CREATE, foundationRequest(101));
    expect(created.body.status).toBe('pending_admin');
    return created.body.id;
  };

  test('only admin decides, and only on requests waiting for admin', async () => {
    const id = await overBudget();
    for (const username of [DEMO.engineer, DEMO.warehouse, DEMO.office]) {
      const other = await as(app, username);
      expect((await other.call('POST', `/api/requisitions/${id}/approve`)).status).toBe(403);
      expect((await other.call('POST', `/api/requisitions/${id}/reject`)).status).toBe(403);
    }

    const admin = await as(app, DEMO.admin);
    const approved = await admin.call<Requisition>('POST', `/api/requisitions/${id}/approve`);
    expect(approved.status).toBe(200);
    expect(approved.body).toMatchObject({
      status: 'pending_warehouse',
      totalCostSatang: 1_515_000,
      approvedByName: 'กฤษณ์ ธนวัฒน์',
      issuedByName: null,
    });
    expect(approved.body.approvedAt).toMatch(/^20\d\d-.*Z$/);

    // Decided once: not twice.
    const again = await admin.call('POST', `/api/requisitions/${id}/approve`);
    expect(again.status).toBe(409);
    expect((await admin.call('POST', `/api/requisitions/${id}/reject`)).status).toBe(409);
  });

  test('a rejected request keeps who rejected it and when', async () => {
    const id = await overBudget();
    const admin = await as(app, DEMO.admin);

    const rejected = await admin.call<Requisition>('POST', `/api/requisitions/${id}/reject`);
    expect(rejected.body.status).toBe('rejected');
    expect(rejected.body).toMatchObject({ rejectedByName: 'กฤษณ์ ธนวัฒน์', approvedByName: null });
    expect(rejected.body.rejectedAt).toMatch(/^20\d\d-.*Z$/);
    // Nothing left the stock and no cost was booked.
    expect(stock()).toBe(240);
    expect(task('t1').actual_cost_satang).toBe(38_500_000);
  });

  test('unknown ids are 404, and a role check comes before the lookup', async () => {
    const admin = await as(app, DEMO.admin);
    for (const action of ['approve', 'reject']) {
      expect((await admin.call('POST', `/api/requisitions/r_nope/${action}`)).status).toBe(404);
    }
    // Admin may not issue at all, so the answer is "not allowed", not "not found".
    expect((await admin.call('POST', '/api/requisitions/r_nope/issue')).status).toBe(403);
    const warehouse = await as(app, DEMO.warehouse);
    expect((await warehouse.call('POST', '/api/requisitions/r_nope/issue')).status).toBe(404);
  });
});

describe('issuing (warehouse)', () => {
  let app: App;
  beforeEach(() => {
    resetDatabase();
    app = createApp();
  });

  test('only warehouse issues, and only what is waiting for the warehouse', async () => {
    for (const username of [DEMO.engineer, DEMO.office, DEMO.admin]) {
      expect((await (await as(app, username)).call('POST', '/api/requisitions/r1/issue')).status).toBe(403);
    }

    const overBudgetId = (await (await as(app, DEMO.engineer)).call<Requisition>('POST', CREATE, foundationRequest(101))).body.id;
    const warehouse = await as(app, DEMO.warehouse);
    expect((await warehouse.call('POST', `/api/requisitions/${overBudgetId}/issue`)).status).toBe(409);

    const issued = await warehouse.call<Requisition>('POST', '/api/requisitions/r1/issue');
    expect(issued.status).toBe(200);
    expect(issued.body).toMatchObject({ status: 'approved', issuedByName: 'นิรันดร์ พงษ์ไทย', itemStock: 210 });
    expect(issued.body.issuedAt).toMatch(/^20\d\d-.*Z$/);

    // r1: 30 bags of cement for task t2.
    expect(stock()).toBe(210);
    expect(task('t2').actual_cost_satang).toBe(23_950_000);
    expect((await warehouse.call('POST', '/api/requisitions/r1/issue')).status).toBe(409);
  });

  test('issuing is refused when the stock has fallen below the requested amount', async () => {
    db.query('UPDATE inventory_items SET stock = 29 WHERE id = ?').run('i1');
    const warehouse = await as(app, DEMO.warehouse);

    const response = await warehouse.call('POST', '/api/requisitions/r1/issue');
    expect(response.status).toBe(409);
    expect(response.body).toEqual({ message: 'สินค้าในคลังไม่เพียงพอ' });
    expect(stock()).toBe(29);
    expect(task('t2').actual_cost_satang).toBe(23_500_000);
    expect((await warehouse.call<Requisition>('GET', '/api/requisitions/r1')).body.status).toBe('pending_warehouse');
  });
});

describe('audit trail of a requisition', () => {
  let app: App;
  beforeEach(() => {
    resetDatabase();
    app = createApp();
  });

  test('every step is recorded with who did it and the facts', async () => {
    const engineer = await as(app, DEMO.engineer);
    const id = (await engineer.call<Requisition>('POST', CREATE, foundationRequest(101))).body.id;
    const admin = await as(app, DEMO.admin);
    await admin.call('POST', `/api/requisitions/${id}/approve`);
    const warehouse = await as(app, DEMO.warehouse);
    await warehouse.call('POST', `/api/requisitions/${id}/issue`);

    const audit = (await admin.call<AuditPage>('GET', `/api/audit?entityType=requisition&entityId=${id}`)).body;
    expect(audit.items).toEqual([
      expect.objectContaining({ userName: 'นิรันดร์ พงษ์ไทย', action: 'requisition.issue', detail: { qty: 101, totalCostSatang: 1_515_000, stockAfter: 139 } }),
      expect.objectContaining({ userName: 'กฤษณ์ ธนวัฒน์', action: 'requisition.approve', detail: null }),
      expect.objectContaining({
        userName: 'สมชาย กิตติพงษ์',
        action: 'requisition.create',
        detail: { projectId: 'p1', taskId: 't1', itemId: 'i1', qty: 101 },
      }),
    ]);
    for (const entry of audit.items) {
      expect(entry.at).toMatch(/^20\d\d-.*Z$/);
      expect(entry.userId).toMatch(/^u_(engineer|admin|warehouse)$/);
    }
  });
});
