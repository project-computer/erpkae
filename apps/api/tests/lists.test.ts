import { beforeEach, describe, expect, test } from 'bun:test';
import { db } from '../src/db';
import { createApp, type App } from '../src/app';
import type { Requisition, RequisitionCounts, RequisitionPage } from '../src/types';
import { client, DEMO, resetDatabase } from './helpers';

const LIST = '/api/requisitions';
const STATUSES = ['pending_admin', 'pending_warehouse', 'approved', 'rejected'] as const;

const insertReq = db.query(
  `INSERT INTO requisitions (id, project_id, task_id, item_id, qty, snapshot_price_satang, total_cost_satang, status, created_at, created_by)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'u_engineer')`
);

/** 120 requisitions, one per second, cycling through statuses, tasks and materials. */
function seedHistory(count = 120): void {
  const start = Date.parse('2026-01-01T00:00:00Z');
  db.transaction(() => {
    for (let n = 1; n <= count; n++) {
      insertReq.run(
        `r_${String(n).padStart(3, '0')}`,
        'p1',
        `t${(n % 3) + 1}`,
        `i${(n % 4) + 1}`,
        1,
        100,
        100,
        STATUSES[n % 4]!,
        new Date(start + n * 1000).toISOString()
      );
    }
  })();
}

const BALANCED: RequisitionCounts = {
  all: 120,
  open: 60,
  closed: 60,
  pending_admin: 30,
  pending_warehouse: 30,
  approved: 30,
  rejected: 30,
};

const ids = (page: RequisitionPage) => page.items.map((req) => req.id);

describe('GET /api/requisitions', () => {
  let app: App;
  beforeEach(() => {
    resetDatabase();
    db.query('DELETE FROM requisitions').run();
    app = createApp();
  });

  test('returns one page of 50, newest first, with the matching total and the tab counts', async () => {
    seedHistory();
    const api = client(app);
    await api.login(DEMO.admin);

    const page = (await api.call<RequisitionPage>('GET', LIST)).body;
    expect(page.total).toBe(120);
    expect(page.limit).toBe(50);
    expect(page.offset).toBe(0);
    expect(page.counts).toEqual(BALANCED);
    expect(ids(page)).toHaveLength(50);
    expect(ids(page)[0]).toBe('r_120');
    expect(ids(page)[49]).toBe('r_071');
  });

  test('pages through the whole history without gaps or repeats', async () => {
    seedHistory();
    const api = client(app);
    await api.login(DEMO.admin);

    const first = (await api.call<RequisitionPage>('GET', `${LIST}?limit=50&offset=0`)).body;
    const second = (await api.call<RequisitionPage>('GET', `${LIST}?limit=50&offset=50`)).body;
    const last = (await api.call<RequisitionPage>('GET', `${LIST}?limit=50&offset=100`)).body;

    expect(ids(second)[0]).toBe('r_070');
    expect(last.items).toHaveLength(20);
    expect(last.offset).toBe(100);
    // `total` is the size of the whole list, not of this page.
    expect(last.total).toBe(120);
    expect(new Set([...ids(first), ...ids(second), ...ids(last)]).size).toBe(120);
  });

  test('the page size is limited to 200 and fractions are rounded down', async () => {
    seedHistory(10);
    const api = client(app);
    await api.login(DEMO.admin);

    expect((await api.call('GET', `${LIST}?limit=5000`)).status).toBe(422);
    expect((await api.call<RequisitionPage>('GET', `${LIST}?limit=199.9`)).body.limit).toBe(199);

    const tiny = (await api.call<RequisitionPage>('GET', `${LIST}?limit=1.9&offset=1.9`)).body;
    expect(tiny.limit).toBe(1);
    expect(tiny.offset).toBe(1);
    expect(tiny.items.map((req) => req.id)).toEqual(['r_009']);

    const past = (await api.call<RequisitionPage>('GET', `${LIST}?offset=500`)).body;
    expect(past.items).toEqual([]);
    expect(past.total).toBe(10);
  });

  test('zero and negative paging values are rejected', async () => {
    const api = client(app);
    await api.login(DEMO.admin);
    for (const query of ['limit=0', 'limit=-5', 'offset=-1']) {
      expect((await api.call('GET', `${LIST}?${query}`)).status).toBe(422);
    }
  });

  test('filters by one status or by the open / closed groups', async () => {
    seedHistory();
    const api = client(app);
    await api.login(DEMO.admin);

    const statusOf = async (status: string) => {
      const page = (await api.call<RequisitionPage>('GET', `${LIST}?status=${status}`)).body;
      return { total: page.total, statuses: new Set(page.items.map((req) => req.status)) };
    };

    expect(await statusOf('all')).toMatchObject({ total: 120 });
    expect(await statusOf('open')).toEqual({ total: 60, statuses: new Set(['pending_admin', 'pending_warehouse']) });
    expect(await statusOf('closed')).toEqual({ total: 60, statuses: new Set(['approved', 'rejected']) });
    for (const status of STATUSES) {
      expect(await statusOf(status)).toEqual({ total: 30, statuses: new Set([status]) });
    }
    expect((await api.call('GET', `${LIST}?status=deleted`)).status).toBe(422);
  });

  test('the tab counts follow the project but ignore the active tab and search', async () => {
    seedHistory();
    const api = client(app);
    await api.login(DEMO.admin);

    const filtered = (await api.call<RequisitionPage>('GET', `${LIST}?status=rejected&q=ไม่มีอยู่จริง`)).body;
    expect(filtered.total).toBe(0);
    expect(filtered.counts).toEqual(BALANCED);
  });

  test('searches item, task, unit and id', async () => {
    seedHistory();
    const api = client(app);
    await api.login(DEMO.admin);

    const search = async (q: string) => {
      const page = (await api.call<RequisitionPage>('GET', `${LIST}?q=${encodeURIComponent(q)}`)).body;
      return { total: page.total, names: new Set(page.items.map((req) => `${req.itemName}|${req.taskName}|${req.unit}`)) };
    };

    // 30 rows use cement, 40 are for the foundation task, 30 are PVC pipe.
    expect((await search('ปูนซีเมนต์')).total).toBe(30);
    expect((await search('ราก')).total).toBe(40);
    expect((await search('ท่อน')).total).toBe(30);
    expect((await search(' r_005 ')).total).toBe(1);
  });

  test('search handles Latin text case-insensitively and LIKE wildcards literally', async () => {
    seedHistory(8);
    db.query(
      `INSERT INTO requisitions (id, project_id, task_id, item_id, qty, snapshot_price_satang, total_cost_satang, status, created_at)
       VALUES ('r_rebar', 'p1', 't1', 'i2', 1, 100, 100, 'approved', '2026-02-01T00:00:00.000Z')`
    ).run();
    db.query("UPDATE inventory_items SET name = 'Rebar SD40' WHERE id = 'i2'").run();
    const api = client(app);
    await api.login(DEMO.admin);

    // Rows r_001 and r_005 use i2, and so does the extra row.
    for (const q of ['rebar', 'REBAR', 'sD40']) {
      const page = (await api.call<RequisitionPage>('GET', `${LIST}?q=${q}`)).body;
      expect(ids(page).sort()).toEqual(['r_001', 'r_005', 'r_rebar']);
      expect(page.total).toBe(3);
    }

    // Without escaping, "%" matches every row and five underscores match any five characters.
    expect((await api.call<RequisitionPage>('GET', `${LIST}?q=%25`)).body.total).toBe(0);
    expect((await api.call<RequisitionPage>('GET', `${LIST}?q=_____'`)).body.total).toBe(0);
    expect((await api.call('GET', `${LIST}?q=${'x'.repeat(101)}`)).status).toBe(422);
  });

  test('filters by project and counts only that project', async () => {
    seedHistory();
    db.query("INSERT INTO projects (id, name, total_days, remaining_days) VALUES ('p2', 'Second project', 10, 5)").run();
    db.query("INSERT INTO tasks (id, project_id, name, budget_satang) VALUES ('t9', 'p2', '9. Other', 50000)").run();
    insertReq.run('r_p2_a', 'p2', 't9', 'i1', 1, 100, 100, 'pending_admin', '2026-03-01T00:00:00.000Z');
    insertReq.run('r_p2_b', 'p2', 't9', 'i1', 1, 100, 100, 'approved', '2026-03-02T00:00:00.000Z');
    const api = client(app);
    await api.login(DEMO.admin);

    const page = (await api.call<RequisitionPage>('GET', `${LIST}?projectId=p2`)).body;
    expect(ids(page)).toEqual(['r_p2_b', 'r_p2_a']);
    expect(page.total).toBe(2);
    expect(page.counts).toEqual({
      all: 2,
      open: 1,
      closed: 1,
      pending_admin: 1,
      pending_warehouse: 0,
      approved: 1,
      rejected: 0,
    });

    const none = (await api.call<RequisitionPage>('GET', `${LIST}?projectId=p404`)).body;
    expect(none.items).toEqual([]);
    expect(none.total).toBe(0);
    expect(Object.values(none.counts).every((count) => count === 0)).toBe(true);
  });

  test('costs are only shown to office and admin; stock is shown to everyone', async () => {
    seedHistory(4);
    // Newest first: rows 4, 3, 2, 1 use materials i1, i4, i3, i2.
    const stocks = [240, 80, 35, 120];
    const pricesInSatang = [15_000, 18_000, 45_000, 25_000];
    const pick = (page: RequisitionPage) =>
      page.items.map((req) => [req.snapshotPriceSatang, req.totalCostSatang, req.itemUnitPriceSatang, req.itemStock]);

    for (const [role, username] of Object.entries(DEMO)) {
      const api = client(app);
      await api.login(username);
      const page = (await api.call<RequisitionPage>('GET', `${LIST}?limit=4`)).body;

      if (role === 'engineer' || role === 'warehouse') {
        expect(pick(page)).toEqual(stocks.map((stock) => [null, null, null, stock]));
      } else {
        expect(pick(page)).toEqual(stocks.map((stock, i) => [100, 100, pricesInSatang[i], stock]));
      }
    }
  });

  test('an empty history is an empty page, not an error', async () => {
    const api = client(app);
    await api.login(DEMO.engineer);
    const page = (await api.call<RequisitionPage>('GET', LIST)).body;
    expect(page.items).toEqual([]);
    expect(page.total).toBe(0);
    expect(Object.values(page.counts).every((count) => count === 0)).toBe(true);
  });
});

describe('GET /api/requisitions/:id', () => {
  let app: App;
  beforeEach(() => {
    resetDatabase();
    app = createApp();
  });

  test('returns one requisition with its stock and the people who acted on it', async () => {
    const api = client(app);
    await api.login(DEMO.admin);
    const req = (await api.call<Requisition>('GET', '/api/requisitions/r1')).body;

    expect(req).toMatchObject({
      id: 'r1',
      projectId: 'p1',
      taskId: 't2',
      itemId: 'i1',
      status: 'pending_warehouse',
      qty: 30,
      itemStock: 240,
      itemUnitPriceSatang: 15_000,
      snapshotPriceSatang: 15_000,
      totalCostSatang: 450_000,
    });
    expect(req.createdAt).toMatch(/^20\d\d-.*Z$/);
  });

  test('404 for an unknown id', async () => {
    const api = client(app);
    await api.login(DEMO.admin);
    const response = await api.call('GET', '/api/requisitions/r_nope');
    expect(response.status).toBe(404);
    expect(response.body).toEqual({ message: 'ไม่พบใบเบิก' });
  });
});
