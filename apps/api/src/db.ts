import { Database } from 'bun:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { hashPassword } from './auth';
import { migrate } from './migrate';

const dbPath = process.env.DATABASE_PATH ?? join(import.meta.dir, '..', 'data', 'erpkae.db');
mkdirSync(dirname(dbPath), { recursive: true });

export const db = new Database(dbPath, { create: true });

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');
// Full sync: a committed requisition, payment or price change survives a power loss.
// The write volume is small enough that the extra fsync does not matter.
db.exec('PRAGMA synchronous = FULL;');
// Wait up to 5s for another writer (for example the backup script) instead of failing at once.
db.exec('PRAGMA busy_timeout = 5000;');

/** The schema is versioned in ../migrations and brought up to date before anything reads or writes. */
export const migrations = migrate(db);
for (const id of migrations.applied) console.log(`[db] applied migration ${id}`);

/**
 * Demo accounts and sample data are created only on an empty database outside production,
 * or when SEED_DEMO=true is set explicitly. A production database never gets known passwords.
 */
export const demoSeedEnabled = process.env.NODE_ENV !== 'production' || process.env.SEED_DEMO === 'true';

const setMeta = (key: string, value: string) =>
  db
    .query(
      `INSERT INTO app_meta (key, value) VALUES (?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`
    )
    .run(key, value);

const getMeta = (key: string): string | null =>
  (db.query('SELECT value FROM app_meta WHERE key = ?').get(key) as { value: string } | null)?.value ??
  null;

/** True when this database was created with the sample project and materials. */
export const isDemoDatabase = () => getMeta('demo_data') === '1';

const DEMO_PROJECT_NAME = 'โครงการบ้านพักอาศัย A (บางนา)';

/** Creates the first accounts when no user exists. */
export function seedUsers(): void {
  const row = db.query('SELECT COUNT(*) AS count FROM users').get() as { count: number };
  if (row.count > 0) return;

  const insert = db.query(
    'INSERT INTO users (id, username, name, role, password_hash) VALUES (?, ?, ?, ?, ?)'
  );

  if (demoSeedEnabled) {
    const seed = db.transaction(() => {
      insert.run('u_engineer', 'somchai', 'สมชาย กิตติพงษ์', 'engineer', hashPassword('demo1234'));
      insert.run('u_warehouse', 'niran', 'นิรันดร์ พงษ์ไทย', 'warehouse', hashPassword('demo1234'));
      insert.run('u_office', 'ploy', 'พลอย ศรีสมุทร', 'office', hashPassword('demo1234'));
      insert.run('u_admin', 'krit', 'กฤษณ์ ธนวัฒน์', 'admin', hashPassword('demo1234'));
    });
    seed();
    console.log('[db] seeded demo accounts (SEED_DEMO is enabled for this environment)');
    return;
  }

  // Production (or SEED_DEMO unset): never seed known demo credentials.
  const username = process.env.ADMIN_USERNAME?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!username || !password) {
    console.warn(
      '[db] No users exist. Create the first admin with `bun run create-user` (see docs/runbook.md).'
    );
    return;
  }
  if (password.length < 8) {
    throw new Error('ADMIN_PASSWORD must be at least 8 characters long');
  }
  const name = process.env.ADMIN_NAME?.trim() || 'Administrator';
  insert.run('u_admin', username, name, 'admin', hashPassword(password));
  console.log(`[db] Created initial admin account "${username}"`);
}

/**
 * Creates the sample project, materials and one requisition on an empty database when demo data
 * is allowed for this environment.
 */
export function seedDemoData(): void {
  const row = db.query('SELECT COUNT(*) AS count FROM projects').get() as { count: number };
  if (row.count > 0) {
    markLegacyDemoData();
    return;
  }
  if (!demoSeedEnabled) return;

  const seed = db.transaction(() => {
    db.query('INSERT INTO projects (id, name, total_days, remaining_days) VALUES (?, ?, ?, ?)').run(
      'p1',
      DEMO_PROJECT_NAME,
      90,
      45
    );

    // Seed amounts are in satang like every other money value (150 baht = 15000).
    const task = db.query(
      'INSERT INTO tasks (id, project_id, name, budget_satang, actual_cost_satang, progress, duration_days) VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    task.run('t1', 'p1', '1. งานฐานราก', 40_000_000, 38_500_000, 100, 15);
    task.run('t2', 'p1', '2. งานโครงสร้างเสา-คาน', 60_000_000, 23_500_000, 45, 30);
    task.run('t3', 'p1', '3. งานระบบไฟฟ้า-ประปา', 30_000_000, 0, 0, 20);

    const item = db.query(
      'INSERT INTO inventory_items (id, sku, name, unit, stock, unit_price_satang) VALUES (?, ?, ?, ?, ?, ?)'
    );
    item.run('i1', 'MAT-001', 'ปูนซีเมนต์ปอร์ตแลนด์', 'ถุง', 240, 15_000);
    item.run('i2', 'MAT-002', 'เหล็กเส้นข้ออ้อย 12mm', 'เส้น', 120, 25_000);
    item.run('i3', 'MAT-003', 'ทรายหยาบก่อสร้าง', 'คิว', 35, 45_000);
    item.run('i4', 'MAT-004', 'ท่อ PVC 4 นิ้ว (ชั้น 8.5)', 'ท่อน', 80, 18_000);

    db.query(
      `INSERT INTO requisitions
         (id, project_id, task_id, item_id, qty, snapshot_price_satang, total_cost_satang, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run('r1', 'p1', 't2', 'i1', 30, 15_000, 450_000, 'pending_warehouse');
  });

  seed();
  setMeta('demo_data', '1');
}

/**
 * Databases created before the flag existed are recognised by the sample project they were
 * seeded with, in every environment: a "production" database that still holds the sample project
 * (and so, most likely, the demo accounts) must show up as demo in /health.
 */
function markLegacyDemoData(): void {
  if (isDemoDatabase()) return;
  const legacy = db.query('SELECT 1 AS one FROM projects WHERE id = ? AND name = ?').get('p1', DEMO_PROJECT_NAME);
  if (legacy) setMeta('demo_data', '1');
}

seedUsers();
seedDemoData();
