import { afterAll, describe, expect, test } from 'bun:test';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { isAbsolute, join, relative } from 'node:path';
import { Database } from 'bun:sqlite';
import { db } from '../src/db';
import { verifyPassword } from '../src/auth';

// The operational scripts run as separate processes, exactly as an operator starts them.
// They open whatever DATABASE_PATH says, or (with nothing set) the real database in apps/api/data.
const ROOT = join(import.meta.dir, '..');

/**
 * A child started without an explicit `env` gets the environment Bun was STARTED with, not the
 * current `process.env`: whatever the preload assigned (DATABASE_PATH) is missing in the child,
 * and a script would then silently open the real database in apps/api/data. So every child gets
 * the test environment passed explicitly, and only after this check proves the tests are isolated.
 */
function testDatabaseEnv(): Record<string, string> {
  const path = process.env.DATABASE_PATH;
  // "Inside the temp folder": a relative path from it that does not climb up with "..".
  const fromTempRoot = path ? relative(tmpdir(), path) : null;
  if (!path || !fromTempRoot || fromTempRoot.startsWith('..') || isAbsolute(fromTempRoot)) {
    throw new Error(
      `Refusing to start a script: DATABASE_PATH (${path ?? 'unset'}) is not inside the temp folder ${tmpdir()}. ` +
        'The tests would run against a real database.'
    );
  }
  return { ...process.env } as Record<string, string>;
}

const tempDirs: string[] = [];
afterAll(() => {
  for (const dir of tempDirs) rmSync(dir, { recursive: true, force: true });
});

const scratch = (prefix: string) => {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
};

const run = (script: string, args: string[]) =>
  Bun.spawnSync([process.execPath, script, ...args], {
    cwd: ROOT,
    env: testDatabaseEnv(),
    stdout: 'pipe',
    stderr: 'pipe',
  });

const output = (result: ReturnType<typeof run>) => `${result.stdout}${result.stderr}`;
const userCount = () => (db.query('SELECT COUNT(*) AS count FROM users').get() as { count: number }).count;

describe('db:backup', () => {
  test('writes a verified copy with a checksum, and prints its path last', () => {
    const out = scratch('erpkae-backup-');
    const result = run('scripts/backup.ts', ['--out', out]);
    expect(result.exitCode).toBe(0);
    expect(output(result)).toContain('Backup verified');

    const files = readdirSync(out).sort();
    expect(files).toHaveLength(2);
    expect(files[0]).toMatch(/^erpkae-\d{8}-\d{6}\.db$/);
    expect(files[1]).toBe(`${files[0]}.sha256`);
    expect(output(result).trim().split('\n').at(-1)).toBe(join(out, files[0]!));

    // The copy is healthy and holds exactly what the live database holds.
    const copy = new Database(join(out, files[0]!), { readonly: true });
    expect(copy.query('PRAGMA integrity_check').get()).toEqual({ integrity_check: 'ok' });
    for (const table of ['users', 'projects', 'tasks', 'inventory_items', 'requisitions']) {
      const sql = `SELECT COUNT(*) AS count FROM ${table}`;
      expect(copy.query(sql).get()).toEqual(db.query(sql).get());
    }
    copy.close();
  });

  test('refuses an unknown option', () => {
    const result = run('scripts/backup.ts', ['--delete-everything']);
    expect(result.exitCode).toBe(2);
    expect(output(result)).toContain('Unknown or incomplete argument');
  });

  test('keeps recent dailies and one backup per recent month, deletes the rest', () => {
    const out = scratch('erpkae-retention-');
    const pad = (n: number) => String(n).padStart(2, '0');
    const stampOf = (daysAgo: number) => {
      const date = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);
      return `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}`;
    };
    const [ancient, lastWinter, recent] = [stampOf(400), stampOf(200), stampOf(2)];
    const dated = [ancient, lastWinter, recent].map((stamp, i) => `erpkae-${stamp}-0${i}0000.db`);
    for (const file of dated) {
      writeFileSync(join(out, file), 'old');
      writeFileSync(join(out, `${file}.sha256`), 'old');
    }

    // Default retention: 7 daily, 12 monthly (360 days). Two days ago is a recent daily and
    // 200 days ago is the newest backup of its month; 400 days ago is past every window.
    const keep = run('scripts/backup.ts', ['--out', out]);
    expect(keep.exitCode).toBe(0);
    const kept = readdirSync(out);
    expect(kept).toHaveLength(6);
    expect(kept).toContain(dated[1]);
    expect(kept).toContain(`${dated[1]}.sha256`);
    expect(kept).toContain(`${dated[2]}.sha256`);
    expect(kept).not.toContain(dated[0]);
    expect(output(keep)).toContain(`Removed old backup ${dated[0]}`);

    // Keep only the newest backup of the current month.
    const prune = run('scripts/backup.ts', ['--out', out, '--keep-daily', '0', '--keep-monthly', '1']);
    expect(prune.exitCode).toBe(0);
    // Directory order differs by filesystem; sort so the .db is always named before its .sha256.
    const remaining = readdirSync(out).sort();
    expect(remaining).toHaveLength(2);
    expect(remaining[0]).toMatch(new RegExp(`^erpkae-${stampOf(0)}-\\d{6}(-\\d+)?\\.db$`));
    expect(remaining[1]).toBe(`${remaining[0]}.sha256`);
  });

  test('a second backup in the same second never overwrites the first', async () => {
    const pad = (n: number) => String(n).padStart(2, '0');
    const stampOfNow = () => {
      const now = new Date();
      return (
        `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}` +
        `-${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}`
      );
    };

    // Occupy the name the script is about to choose, then run it straight away. Start just after
    // a second boundary so the clock cannot move under us; each attempt gets its own folder.
    let outcome: { result: ReturnType<typeof run>; out: string; taken: string } | undefined;
    for (let attempt = 0; attempt < 3 && !outcome; attempt++) {
      const out = scratch(`erpkae-collision-${attempt}-`);
      while (new Date().getUTCMilliseconds() > 150) await Bun.sleep(5);

      const taken = `erpkae-${stampOfNow()}.db`;
      writeFileSync(join(out, taken), 'earlier backup');
      const result = run('scripts/backup.ts', ['--out', out]);
      const reported = output(result).trimEnd().split('\n').at(-1);
      if (reported === join(out, `${taken.slice(0, -3)}-2.db`)) outcome = { result, out, taken };
    }

    expect(outcome).toBeDefined();
    const { result, out, taken } = outcome!;
    const second = `${taken.slice(0, -3)}-2.db`;
    expect(result.exitCode).toBe(0);
    expect(readFileSync(join(out, taken), 'utf8')).toBe('earlier backup');
    expect(readdirSync(out).sort()).toEqual([taken, second, `${second}.sha256`].sort());
  });

  test('a negative retention setting is refused', () => {
    const result = run('scripts/backup.ts', ['--keep-daily', '-1']);
    expect(result.exitCode).toBe(2);
  });
});

describe('create-user', () => {
  const user = (username: string) =>
    db.query('SELECT name, role, disabled, password_hash FROM users WHERE username = ?').get(username) as
      | { name: string; role: string; disabled: number; password_hash: string }
      | undefined;

  test('creates an account that can sign in', async () => {
    const created = run('scripts/create-user.ts', ['script.user', 'Script User', 'office', 'script-password']);
    expect(created.exitCode).toBe(0);

    const row = user('script.user')!;
    expect(row).toMatchObject({ name: 'Script User', role: 'office', disabled: 0 });
    expect(await verifyPassword('script-password', row.password_hash)).toBe(true);
    // A password given on the command line is never printed back.
    expect(output(created)).not.toContain('script-password');
  });

  test('generates a password and shows it exactly once', async () => {
    const generated = run('scripts/create-user.ts', ['generated.user', 'Generated', 'engineer']);
    expect(generated.exitCode).toBe(0);

    const password = /Password for "generated\.user": (\S+)/.exec(output(generated))![1]!;
    expect(password.length).toBeGreaterThanOrEqual(16);
    expect(await verifyPassword(password, user('generated.user')!.password_hash)).toBe(true);
  });

  test('repairs an existing account: new password, active again, signed out everywhere', async () => {
    db.query("UPDATE users SET disabled = 1 WHERE username = 'script.user'").run();
    db.query(
      `INSERT INTO sessions (token, user_id, expires_at)
       VALUES ('stale-session', (SELECT id FROM users WHERE username = 'script.user'), '2099-01-01T00:00:00.000Z')`
    ).run();

    // The username is matched without case; the name and role are replaced.
    const repaired = run('scripts/create-user.ts', ['SCRIPT.USER', 'Renamed Person', 'admin', 'a-new-password-2']);
    expect(repaired.exitCode).toBe(0);
    expect(output(repaired)).toContain('Updated account "script.user"');

    const row = user('script.user')!;
    expect(row).toMatchObject({ name: 'Renamed Person', role: 'admin', disabled: 0 });
    expect(await verifyPassword('a-new-password-2', row.password_hash)).toBe(true);
    expect(await verifyPassword('script-password', row.password_hash)).toBe(false);
    expect(db.query("SELECT COUNT(*) AS count FROM sessions WHERE token = 'stale-session'").get()).toEqual({ count: 0 });
  });

  test('refuses bad input without touching the database', () => {
    const before = userCount();
    // (An existing username is not an error: the account is repaired, as tested above.)
    for (const args of [
      ['ab', 'Too Short', 'admin', 'a-long-password'], // username under 3 characters
      ['has space', 'X', 'admin', 'a-long-password'],
      ['fine.name', 'X', 'boss', 'a-long-password'], // unknown role
      ['fine.name', 'X', 'admin', 'short'], // weak password
      ['fine.name'], // missing arguments
    ]) {
      const result = run('scripts/create-user.ts', args);
      expect(result.exitCode).toBe(1);
      expect(output(result)).not.toContain('Created account');
      expect(output(result)).not.toContain('Updated account');
    }
    expect(userCount()).toBe(before);
  });
});

describe('db:verify', () => {
  test('accepts a verified backup and reports migrations and row counts', () => {
    const out = scratch('erpkae-verify-');
    const backup = run('scripts/backup.ts', ['--out', out]);
    expect(backup.exitCode).toBe(0);
    const backupPath = output(backup).trim().split('\n').at(-1)!;

    const result = run('scripts/verify-db.ts', [backupPath]);
    expect(result.exitCode).toBe(0);
    expect(output(result)).toContain('Database verification passed');
    const report = JSON.parse(result.stdout.toString().split('\nDatabase verification passed')[0]!);
    expect(report.ok).toBe(true);
    expect(report.integrity).toBe('ok');
    expect(report.foreignKeyErrors).toBe(0);
    expect(report.migrations).toEqual([
      '001_baseline',
      '002_list_indexes_actors',
      '003_money_satang',
      '004_requisition_query_indexes',
    ]);
    expect(report.counts.users).toBeGreaterThanOrEqual(1);
    expect(report.counts.projects).toBeGreaterThanOrEqual(0);
  });

  test('rejects a file that is not a database', () => {
    const dir = scratch('erpkae-verify-bad-');
    const path = join(dir, 'broken.db');
    writeFileSync(path, 'this is not a sqlite database');

    const result = run('scripts/verify-db.ts', [path]);
    expect(result.exitCode).toBe(1);
    expect(output(result)).toContain('Database verification FAILED');
  });

  test('rejects a database without the expected schema', () => {
    const dir = scratch('erpkae-verify-empty-');
    const path = join(dir, 'empty.db');
    const database = new Database(path);
    database.exec('CREATE TABLE unrelated (id INTEGER PRIMARY KEY)');
    database.close();

    const result = run('scripts/verify-db.ts', [path]);
    expect(result.exitCode).toBe(1);
    const text = output(result);
    expect(text).toContain('schema_migrations table is missing');
    expect(text).toContain('table projects is missing');
  });

  test('rejects a missing file and requires a path', () => {
    const missing = run('scripts/verify-db.ts', [join(scratch('erpkae-verify-missing-'), 'nope.db')]);
    expect(missing.exitCode).toBe(1);
    expect(output(missing)).toContain('file not found');

    const usage = run('scripts/verify-db.ts', []);
    expect(usage.exitCode).toBe(2);
    expect(output(usage)).toContain('Usage: bun scripts/verify-db.ts');
  });
});
