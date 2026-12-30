import { afterAll, describe, expect, test } from 'bun:test';
import {
  copyFileSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Database } from 'bun:sqlite';
import { db, migrations } from '../src/db';
import { MIGRATIONS_DIR, migrate } from '../src/migrate';

const tempDirs: string[] = [];
const tempDir = () => {
  const dir = mkdtempSync(join(tmpdir(), 'erpkae-migrate-'));
  tempDirs.push(dir);
  return dir;
};
afterAll(() => {
  for (const dir of tempDirs) rmSync(dir, { recursive: true, force: true });
});

const migrationFiles = () =>
  readdirSync(MIGRATIONS_DIR)
    .filter((file) => file.endsWith('.sql'))
    .sort();

/** A private copy of the migrations folder, so the real one is never edited by a test. */
const copyMigrations = () => {
  const dir = tempDir();
  for (const file of migrationFiles()) copyFileSync(join(MIGRATIONS_DIR, file), join(dir, file));
  return dir;
};

const names = (database: Database, type: string) =>
  (
    database
      .query("SELECT name FROM sqlite_master WHERE type = ? ORDER BY name")
      .all(type) as { name: string }[]
  ).map((row) => row.name);

describe('migrations', () => {
  test('a new database runs every migration once and gets the full schema', () => {
    // The test database was created through the same code path as a fresh deployment.
    expect(migrations.applied).toEqual([
      '001_baseline',
      '002_list_indexes_actors',
      '003_money_satang',
      '004_requisition_query_indexes',
    ]);

    expect(names(db, 'table')).toEqual(
      expect.arrayContaining([
        'app_meta',
        'audit_log',
        'inventory_items',
        'projects',
        'requisitions',
        'schema_migrations',
        'sessions',
        'tasks',
        'users',
      ])
    );
    expect(names(db, 'index')).toEqual(
      expect.arrayContaining([
        'idx_req_created',
        'idx_req_status_created',
        'idx_req_project_created',
        'idx_req_task_status',
        'idx_sessions_expires',
        'idx_audit_entity',
      ])
    );
    expect(names(db, 'index')).not.toContain('idx_req_status');
  });

  test('running again applies nothing', () => {
    expect(migrate(db).applied).toEqual([]);
  });

  test('line endings (Windows vs Linux checkouts) do not change a checksum', () => {
    const dir = copyMigrations();
    // Every migration file, including the third, must hash the same after a Windows checkout.
    for (const file of migrationFiles()) {
      const crlf = readFileSync(join(dir, file), 'utf8').replace(/\r?\n/g, '\r\n');
      writeFileSync(join(dir, file), crlf);
    }
    expect(migrate(db, dir).applied).toEqual([]);
  });

  test('a database from before migrations keeps its data and is upgraded in place', () => {
    const dir = tempDir();
    const path = join(dir, 'legacy.db');
    const baseline = migrationFiles().find((file) => file.startsWith('001_'))!;

    // Exactly the schema an installation had before migrations existed.
    const legacy = new Database(path);
    legacy.exec(readFileSync(join(MIGRATIONS_DIR, baseline), 'utf8'));
    legacy.exec(`
      INSERT INTO users (id, username, name, role, password_hash) VALUES ('u1', 'legacy', 'Legacy User', 'admin', 'x');
      INSERT INTO projects (id, name, total_days, remaining_days) VALUES ('p1', 'Old project', 10, 5);
      INSERT INTO tasks (id, project_id, name, budget) VALUES ('t1', 'p1', 'Old task', 100);
      INSERT INTO inventory_items (id, sku, name, unit, stock, unit_price) VALUES ('i1', 'MAT-001', 'Cement', 'bag', 5, 50);
      INSERT INTO requisitions (id, project_id, task_id, item_id, qty, snapshot_price, total_cost, status)
        VALUES ('r1', 'p1', 't1', 'i1', 1, 50, 50, 'approved');
    `);
    expect(names(legacy, 'table')).not.toContain('schema_migrations');
    legacy.close();

    const upgraded = new Database(path);
    expect(migrate(upgraded).applied).toEqual([
      '001_baseline',
      '002_list_indexes_actors',
      '003_money_satang',
      '004_requisition_query_indexes',
    ]);

    // Existing rows survive; their new columns start out empty.
    expect(upgraded.query('SELECT qty, status FROM requisitions WHERE id = ?').get('r1')).toEqual({
      qty: 1,
      status: 'approved',
    });
    expect(
      upgraded
        .query('SELECT created_by, issued_by, issued_at FROM requisitions WHERE id = ?')
        .get('r1')
    ).toEqual({ created_by: null, issued_by: null, issued_at: null });
    // Amounts that were stored in whole baht are converted to satang (1 baht = 100 satang).
    expect(
      upgraded.query('SELECT budget_satang, actual_cost_satang FROM tasks WHERE id = ?').get('t1')
    ).toEqual({ budget_satang: 10_000, actual_cost_satang: 0 });
    expect(upgraded.query('SELECT unit_price_satang FROM inventory_items WHERE id = ?').get('i1')).toEqual({
      unit_price_satang: 5_000,
    });
    expect(
      upgraded
        .query('SELECT snapshot_price_satang, total_cost_satang FROM requisitions WHERE id = ?')
        .get('r1')
    ).toEqual({ snapshot_price_satang: 5_000, total_cost_satang: 5_000 });
    expect(upgraded.query('SELECT username, disabled FROM users').get()).toEqual({
      username: 'legacy',
      disabled: 0,
    });
    expect(migrate(upgraded).applied).toEqual([]);
    upgraded.close();
  });

  test('refuses to start when an applied migration was edited afterwards', () => {
    const dir = copyMigrations();
    const latest = migrationFiles().find((file) => file.startsWith('002_'))!;
    writeFileSync(join(dir, latest), `${readFileSync(join(dir, latest), 'utf8')}-- edited later\n`);
    expect(() => migrate(db, dir)).toThrow(/002_list_indexes_actors was changed after it was applied/);
  });

  test('refuses to start when an applied migration file is missing', () => {
    const dir = copyMigrations();
    rmSync(join(dir, migrationFiles().find((file) => file.startsWith('002_'))!));
    expect(() => migrate(db, dir)).toThrow(/002_list_indexes_actors is recorded in the database but its file is missing/);
  });

  test('a failing migration is rolled back and not recorded', () => {
    const dir = tempDir();
    for (const file of migrationFiles()) copyFileSync(join(MIGRATIONS_DIR, file), join(dir, file));
    writeFileSync(join(dir, '005_broken.sql'), 'CREATE TABLE half (id INTEGER PRIMARY KEY);\nTHIS IS NOT SQL;\n');

    const path = join(dir, 'scratch.db');
    const scratch = new Database(path);
    migrate(scratch);
    expect(() => migrate(scratch, dir)).toThrow();
    expect(names(scratch, 'table')).not.toContain('half');
    expect(
      (scratch.query('SELECT COUNT(*) AS count FROM schema_migrations').get() as { count: number }).count
    ).toBe(4);
    scratch.close();
  });
});
