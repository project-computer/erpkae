import { Database } from 'bun:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { hashPassword } from './auth';

const dbPath = process.env.DATABASE_PATH ?? join(import.meta.dir, '..', 'data', 'erpkae.db');
mkdirSync(dirname(dbPath), { recursive: true });

export const db = new Database(dbPath, { create: true });

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
  CREATE TABLE IF NOT EXISTS projects (
    id             TEXT PRIMARY KEY,
    name           TEXT NOT NULL,
    total_days     INTEGER NOT NULL,
    remaining_days INTEGER NOT NULL,
    created_at     TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS tasks (
    id            TEXT PRIMARY KEY,
    project_id    TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    name          TEXT NOT NULL,
    budget        INTEGER NOT NULL,
    actual_cost   INTEGER NOT NULL DEFAULT 0,
    progress      INTEGER NOT NULL DEFAULT 0,
    duration_days INTEGER NOT NULL DEFAULT 15
  );

  CREATE TABLE IF NOT EXISTS inventory_items (
    id         TEXT PRIMARY KEY,
    sku        TEXT NOT NULL UNIQUE,
    name       TEXT NOT NULL,
    unit       TEXT NOT NULL,
    stock      INTEGER NOT NULL DEFAULT 0,
    unit_price INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS requisitions (
    id             TEXT PRIMARY KEY,
    project_id     TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    task_id        TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    item_id        TEXT NOT NULL REFERENCES inventory_items(id),
    qty            INTEGER NOT NULL,
    snapshot_price INTEGER NOT NULL,
    total_cost     INTEGER NOT NULL,
    status         TEXT NOT NULL DEFAULT 'pending_warehouse',
    created_at     TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_tasks_project ON tasks(project_id);
  CREATE INDEX IF NOT EXISTS idx_req_status ON requisitions(status);
  CREATE INDEX IF NOT EXISTS idx_req_task ON requisitions(task_id);
  CREATE INDEX IF NOT EXISTS idx_req_item ON requisitions(item_id);

  CREATE TABLE IF NOT EXISTS users (
    id            TEXT PRIMARY KEY,
    username      TEXT NOT NULL UNIQUE,
    name          TEXT NOT NULL,
    role          TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    created_at    TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token      TEXT PRIMARY KEY,
    user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    expires_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
`);

const seedDemoUsers = process.env.NODE_ENV !== 'production' || process.env.SEED_DEMO_USERS === 'true';

function seedUsers() {
  const row = db.query('SELECT COUNT(*) AS count FROM users').get() as { count: number };
  if (row.count > 0) return;

  const insert = db.query(
    'INSERT INTO users (id, username, name, role, password_hash) VALUES (?, ?, ?, ?, ?)'
  );

  if (seedDemoUsers) {
    const seed = db.transaction(() => {
      insert.run('u_engineer', 'somchai', 'สมชาย กิตติพงษ์', 'engineer', hashPassword('demo1234'));
      insert.run('u_warehouse', 'niran', 'นิรันดร์ พงษ์ไทย', 'warehouse', hashPassword('demo1234'));
      insert.run('u_office', 'ploy', 'พลอย ศรีสมุทร', 'office', hashPassword('demo1234'));
      insert.run('u_admin', 'krit', 'กฤษณ์ ธนวัฒน์', 'admin', hashPassword('demo1234'));
    });
    seed();
    return;
  }

  // Production (or SEED_DEMO_USERS unset): never seed known demo credentials.
  const username = process.env.ADMIN_USERNAME?.trim();
  const password = process.env.ADMIN_PASSWORD;
  if (!username || !password) {
    console.warn(
      '[db] No users exist. Set ADMIN_USERNAME and ADMIN_PASSWORD to create the first admin account.'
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

seedUsers();

function seedIfEmpty() {
  const row = db.query('SELECT COUNT(*) AS count FROM projects').get() as { count: number };
  if (row.count > 0) return;

  const seed = db.transaction(() => {
    const project = db.query(
      'INSERT INTO projects (id, name, total_days, remaining_days) VALUES (?, ?, ?, ?)'
    );
    project.run('p1', 'โครงการบ้านพักอาศัย A (บางนา)', 90, 45);

    const task = db.query(
      'INSERT INTO tasks (id, project_id, name, budget, actual_cost, progress, duration_days) VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    task.run('t1', 'p1', '1. งานฐานราก', 400000, 385000, 100, 15);
    task.run('t2', 'p1', '2. งานโครงสร้างเสา-คาน', 600000, 235000, 45, 30);
    task.run('t3', 'p1', '3. งานระบบไฟฟ้า-ประปา', 300000, 0, 0, 20);

    const item = db.query(
      'INSERT INTO inventory_items (id, sku, name, unit, stock, unit_price) VALUES (?, ?, ?, ?, ?, ?)'
    );
    item.run('i1', 'MAT-001', 'ปูนซีเมนต์ปอร์ตแลนด์', 'ถุง', 240, 150);
    item.run('i2', 'MAT-002', 'เหล็กเส้นข้ออ้อย 12mm', 'เส้น', 120, 250);
    item.run('i3', 'MAT-003', 'ทรายหยาบก่อสร้าง', 'คิว', 35, 450);
    item.run('i4', 'MAT-004', 'ท่อ PVC 4 นิ้ว (ชั้น 8.5)', 'ท่อน', 80, 180);

    db.query(
      'INSERT INTO requisitions (id, project_id, task_id, item_id, qty, snapshot_price, total_cost, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    ).run('r1', 'p1', 't2', 'i1', 30, 150, 4500, 'pending_warehouse');
  });

  seed();
}

seedIfEmpty();
