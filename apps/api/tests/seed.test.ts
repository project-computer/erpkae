import { afterAll, describe, expect, test } from 'bun:test';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Database } from 'bun:sqlite';
import { verifyPassword } from '../src/auth';
import { MIGRATIONS_DIR } from '../src/migrate';

// These rules depend on environment variables that are read once, when the database module loads,
// so each case starts the module in its own process with a fresh database.
const tempDirs: string[] = [];
afterAll(() => {
  for (const dir of tempDirs) rmSync(dir, { recursive: true, force: true });
});

function scratchPath(name: string): string {
  const dir = mkdtempSync(join(tmpdir(), 'erpkae-seed-'));
  tempDirs.push(dir);
  return join(dir, name);
}

/** Loads the database module in its own process, as a fresh start of the API would. */
function startApi(env: Record<string, string | undefined>, dbPath = scratchPath('seed.db')) {
  const result = Bun.spawnSync([process.execPath, '-e', "await import('./src/db')"], {
    cwd: join(import.meta.dir, '..'),
    env: { ...process.env, DATABASE_PATH: dbPath, ADMIN_USERNAME: '', ADMIN_PASSWORD: '', ...env },
    stdout: 'pipe',
    stderr: 'pipe',
  });
  const output = `${result.stdout}${result.stderr}`;
  return { dbPath, exitCode: result.exitCode, output };
}

const open = (path: string) => new Database(path, { readonly: true });

const count = (database: Database, table: string) =>
  (database.query(`SELECT COUNT(*) AS count FROM ${table}`).get() as { count: number }).count;

const demoFlag = (database: Database) =>
  database.query("SELECT value FROM app_meta WHERE key = 'demo_data'").get()?.value ?? null;

describe('first start on an empty database', () => {
  test('production never creates demo accounts or sample data', () => {
    const run = startApi({ NODE_ENV: 'production' });
    expect(run.exitCode).toBe(0);
    const database = open(run.dbPath);
    expect(count(database, 'users')).toBe(0);
    expect(count(database, 'projects')).toBe(0);
    expect(count(database, 'inventory_items')).toBe(0);
    database.close();
    expect(run.output).toContain('No users exist');
  });

  test('production creates the first admin from ADMIN_* and nothing else', async () => {
    const run = startApi({
      NODE_ENV: 'production',
      ADMIN_USERNAME: 'Owner',
      ADMIN_NAME: 'เจ้าของกิจการ',
      ADMIN_PASSWORD: 'a-long-password',
    });
    expect(run.exitCode).toBe(0);
    const database = open(run.dbPath);
    const user = database
      .query('SELECT username, name, role, password_hash, disabled FROM users')
      .get() as {
      username: string;
      name: string;
      role: string;
      password_hash: string;
      disabled: number;
    };
    expect(user).toMatchObject({ username: 'owner', name: 'เจ้าของกิจการ', role: 'admin', disabled: 0 });
    expect(await verifyPassword('a-long-password', user.password_hash)).toBe(true);
    expect(count(database, 'users')).toBe(1);
    expect(count(database, 'projects')).toBe(0);
    database.close();
  });

  test('a short ADMIN_PASSWORD stops the start instead of creating a weak account', () => {
    const run = startApi({ NODE_ENV: 'production', ADMIN_USERNAME: 'owner', ADMIN_PASSWORD: 'short' });
    expect(run.exitCode).not.toBe(0);
    expect(run.output).toContain('ADMIN_PASSWORD must be at least 8 characters long');
    const database = open(run.dbPath);
    expect(count(database, 'users')).toBe(0);
    database.close();
  });

  test('SEED_DEMO=true is the explicit opt-in for demo data in production mode', () => {
    const run = startApi({ NODE_ENV: 'production', SEED_DEMO: 'true' });
    expect(run.exitCode).toBe(0);
    const database = open(run.dbPath);
    expect(count(database, 'users')).toBe(4);
    expect(count(database, 'projects')).toBe(1);
    expect(database.query("SELECT value FROM app_meta WHERE key = 'demo_data'").get()).toEqual({
      value: '1',
    });
    database.close();
  });

  test('outside production the demo database is created automatically', () => {
    const run = startApi({ NODE_ENV: 'development' });
    expect(run.exitCode).toBe(0);
    const database = open(run.dbPath);
    expect(count(database, 'users')).toBe(4);
    expect(count(database, 'requisitions')).toBe(1);
    // Demo amounts are seeded in satang: cement at 150 baht = 15,000 satang.
    expect(database.query("SELECT budget_satang FROM tasks WHERE id = 't1'").get()).toEqual({ budget_satang: 40_000_000 });
    expect(database.query("SELECT unit_price_satang FROM inventory_items WHERE id = 'i1'").get()).toEqual({ unit_price_satang: 15_000 });
    database.close();
  });
});

describe('a database that already holds data', () => {
  /** A database from before migrations existed: the baseline tables and nothing else. */
  function legacyDatabase(projectName: string): string {
    const path = scratchPath('legacy.db');
    const legacy = new Database(path);
    legacy.exec(readFileSync(join(MIGRATIONS_DIR, '001_baseline.sql'), 'utf8'));
    legacy.exec(`
      INSERT INTO users (id, username, name, role, password_hash) VALUES ('u_krit', 'krit', 'กฤษณ์', 'admin', 'x');
      INSERT INTO projects (id, name, total_days, remaining_days) VALUES ('p1', '${projectName}', 90, 45);
      INSERT INTO tasks (id, project_id, name, budget) VALUES ('t1', 'p1', 'Task', 100);
    `);
    legacy.close();
    return path;
  }

  test('one that was seeded as a demo before the flag existed is still recognised as demo', () => {
    const path = legacyDatabase('โครงการบ้านพักอาศัย A (บางนา)');
    const run = startApi({ NODE_ENV: 'production' }, path);
    expect(run.exitCode).toBe(0);

    const database = open(path);
    expect(demoFlag(database)).toBe('1');
    // Marked, not touched: no accounts, materials or projects were added.
    expect(count(database, 'users')).toBe(1);
    expect(count(database, 'projects')).toBe(1);
    expect(count(database, 'inventory_items')).toBe(0);
    database.close();
  });

  test('one with real data is never marked as demo', () => {
    const path = legacyDatabase('โครงการคอนโด รัชดา');
    const run = startApi({ NODE_ENV: 'production' }, path);
    expect(run.exitCode).toBe(0);

    const database = open(path);
    expect(demoFlag(database)).toBeNull();
    expect(count(database, 'users')).toBe(1);
    database.close();
  });

  test('ADMIN_* only applies when no account exists yet', () => {
    const path = legacyDatabase('โครงการคอนโด รัชดา');
    const run = startApi({ NODE_ENV: 'production', ADMIN_USERNAME: 'owner', ADMIN_PASSWORD: 'a-long-password' }, path);
    expect(run.exitCode).toBe(0);

    const database = open(path);
    expect(database.query('SELECT username, role FROM users').all()).toEqual([{ username: 'krit', role: 'admin' }]);
    expect(run.output).not.toContain('Created initial admin account');
    database.close();
  });
});
