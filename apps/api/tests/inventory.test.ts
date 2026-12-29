import { beforeEach, describe, expect, test } from 'bun:test';
import { db } from '../src/db';
import { createApp, type App } from '../src/app';
import type { InventoryItem } from '../src/types';
import { client, DEMO, resetDatabase } from './helpers';

const as = async (app: App, username: string) => {
  const api = client(app);
  await api.login(username);
  return api;
};

const skuOf = (id: string) => (db.query('SELECT sku FROM inventory_items WHERE id = ?').get(id) as { sku: string }).sku;
const item = (id: string) =>
  db.query('SELECT stock, unit_price_satang FROM inventory_items WHERE id = ?').get(id) as {
    stock: number;
    unit_price_satang: number;
  };

describe('inventory', () => {
  let app: App;
  beforeEach(() => {
    resetDatabase();
    app = createApp();
  });

  test('everyone signed in sees the catalogue; prices are for office and admin', async () => {
    for (const [role, username] of Object.entries(DEMO)) {
      const items = (await (await as(app, username)).call<InventoryItem[]>('GET', '/api/inventory')).body;
      expect(items.map((item) => item.id)).toEqual(['i1', 'i2', 'i3', 'i4']);
      // `priced` tells everyone whether a material may be requested; the price itself is not for all.
      expect(items[3]).toMatchObject({ name: 'ท่อ PVC 4 นิ้ว (ชั้น 8.5)', unit: 'ท่อน', stock: 80, priced: true });
      expect(items[3]!.unitPriceSatang).toBe(role === 'office' || role === 'admin' ? 18_000 : null);
    }
  });

  test('office adds a priced material; warehouse adds one that office prices later', async () => {
    const office = await as(app, DEMO.office);
    const warehouse = await as(app, DEMO.warehouse);

    // 152.50 baht: satang keep the fraction that whole-baht amounts would round away.
    const priced = await office.call<InventoryItem>('POST', '/api/inventory', {
      name: 'หินปูน',
      unit: 'ตร.ม.',
      stock: 12,
      unitPriceSatang: 15_250,
    });
    expect(priced.status).toBe(200);
    expect(priced.body).toMatchObject({ name: 'หินปูน', unit: 'ตร.ม.', stock: 12, unitPriceSatang: 15_250, priced: true });

    // Office must give a price.
    expect((await office.call('POST', '/api/inventory', { name: 'ทรายละเอียด', unit: 'คิว', stock: 5 })).status).toBe(400);

    const unpriced = await warehouse.call<InventoryItem>('POST', '/api/inventory', { name: 'ทรายละเอียด', unit: 'คิว', stock: 5 });
    expect(unpriced.status).toBe(200);
    expect(unpriced.body).toMatchObject({ stock: 5, unitPriceSatang: null, priced: false });

    // Warehouse cannot sneak in a price: it is ignored until office sets one.
    const sneaky = await warehouse.call<InventoryItem>('POST', '/api/inventory', { name: 'ไม้ระแนง', unit: 'ท่อน', stock: 3, unitPriceSatang: 9_900 });
    expect(sneaky.body).toMatchObject({ unitPriceSatang: null, priced: false });

    expect((await (await as(app, DEMO.engineer)).call('POST', '/api/inventory', { name: 'x', unit: 'x', stock: 1 })).status).toBe(403);
    expect((await office.call('POST', '/api/inventory', { name: '   ', unit: 'คิว', stock: 1, unitPriceSatang: 100 })).status).toBe(422);
    // The old whole-baht field name is refused, so a forgotten conversion cannot slip through.
    expect((await office.call('POST', '/api/inventory', { name: 'เก่า', unit: 'คิว', stock: 1, unitPrice: 320 })).status).toBe(400);
  });

  test('the SKU keeps counting past 999 (text order would have reused MAT-999)', async () => {
    // The catalogue already holds MAT-001..004; fill it up to MAT-999 directly.
    const insert = db.query("INSERT INTO inventory_items (id, sku, name, unit, stock, unit_price_satang) VALUES (?, ?, ?, 'unit', 1, 100)");
    db.transaction(() => {
      for (let n = 5; n <= 999; n++) insert.run(`i_bulk_${n}`, `MAT-${String(n).padStart(3, '0')}`, `Bulk ${n}`);
    })();

    const office = await as(app, DEMO.office);
    const first = (await office.call<InventoryItem>('POST', '/api/inventory', { name: 'One thousand', unit: 'u', stock: 1, unitPriceSatang: 100 })).body;
    const second = (await office.call<InventoryItem>('POST', '/api/inventory', { name: 'One thousand and one', unit: 'u', stock: 1, unitPriceSatang: 100 })).body;

    expect(skuOf(first.id)).toBe('MAT-1000');
    expect(skuOf(second.id)).toBe('MAT-1001');
    expect((await office.call<InventoryItem[]>('GET', '/api/inventory')).body).toHaveLength(1001);
  });

  test('warehouse receives stock; office changes the price', async () => {
    const warehouse = await as(app, DEMO.warehouse);
    const office = await as(app, DEMO.office);
    const unpriced = (await warehouse.call<InventoryItem>('POST', '/api/inventory', { name: 'ลวดเหล็ก', unit: 'ม้วน', stock: 4 })).body;

    expect((await office.call('POST', `/api/inventory/${unpriced.id}/receive`, { qty: 6 })).status).toBe(403);
    const received = await warehouse.call<InventoryItem>('POST', `/api/inventory/${unpriced.id}/receive`, { qty: 6 });
    expect(received.body).toMatchObject({ stock: 10, priced: false });

    expect((await warehouse.call('PATCH', `/api/inventory/${unpriced.id}/price`, { unitPriceSatang: 7_500 })).status).toBe(403);
    const priced = await office.call<InventoryItem>('PATCH', `/api/inventory/${unpriced.id}/price`, { unitPriceSatang: 7_550 });
    expect(priced.body).toMatchObject({ stock: 10, unitPriceSatang: 7_550, priced: true });
    expect(item(unpriced.id)).toEqual({ stock: 10, unit_price_satang: 7_550 });

    // A price change is recorded with before and after values, in satang like every amount.
    await office.call('PATCH', `/api/inventory/i1/price`, { unitPriceSatang: 16_000 });
    expect(db.query("SELECT detail FROM audit_log WHERE action = 'inventory.price' ORDER BY id DESC LIMIT 1").get()).toEqual({
      detail: JSON.stringify({ fromSatang: 15_000, toSatang: 16_000 }),
    });
  });

  test('unknown materials and impossible values are rejected', async () => {
    const warehouse = await as(app, DEMO.warehouse);
    const office = await as(app, DEMO.office);

    expect((await warehouse.call('POST', '/api/inventory/i404/receive', { qty: 1 })).status).toBe(404);
    expect((await office.call('PATCH', '/api/inventory/i404/price', { unitPriceSatang: 100 })).status).toBe(404);
    for (const qty of [0, -1, 2.5]) {
      expect((await warehouse.call('POST', '/api/inventory/i1/receive', { qty })).status).toBe(422);
    }
    // Satang are whole numbers: half a satang is not a price.
    for (const unitPriceSatang of [0, -5, 1.5]) {
      expect((await office.call('PATCH', '/api/inventory/i1/price', { unitPriceSatang })).status).toBe(422);
    }
    // Receiving stock cannot push a level past the documented maximum (it would leave the exact integer range).
    db.query("UPDATE inventory_items SET stock = 1000000000 WHERE id = 'i1'").run();
    const capped = await warehouse.call('POST', '/api/inventory/i1/receive', { qty: 1 });
    expect(capped.status).toBe(400);
    expect(capped.body).toEqual({ message: 'จำนวนสต็อกต้องไม่เกิน 1000000000' });
    expect(item('i1').stock).toBe(1_000_000_000);
  });
});
