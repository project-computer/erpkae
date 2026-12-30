// Daily off-site archive and replica check. Runs inside the API image, normally as a one-off
// container started by deploy/scripts/daily-backup.sh (host cron or manual).
//
//   bun scripts/daily-backup.ts [--out /data/backups]
//
// 1. Runs the verified local backup (VACUUM INTO, integrity, row counts, retention).
// 2. Uploads the new .db and its .sha256 to the private bucket (Cloudflare R2) under
//    <BACKUP_PREFIX>/ and confirms the uploaded size matches.
// 3. Restores the Litestream replica into a temporary file and verifies it (integrity, foreign
//    keys, migrations, tables): evidence that the continuous replica is usable, not just present.
// 4. Pings BACKUP_PING_URL (dead-man's-switch monitor). On any failure it signals <url>/fail and
//    exits non-zero, so a missed or failed run raises an alert.
//
// Environment: LITESTREAM_BUCKET, LITESTREAM_ENDPOINT, LITESTREAM_REGION,
// LITESTREAM_ACCESS_KEY_ID, LITESTREAM_SECRET_ACCESS_KEY (the same scoped bucket token as
// replication), DATABASE_PATH, LITESTREAM_CONFIG, BACKUP_PREFIX, BACKUP_PING_URL.

import { S3Client } from 'bun';
import { mkdtempSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { verifyDatabaseFile, type DatabaseReport } from './verify-db';

const databasePath = process.env.DATABASE_PATH ?? join(import.meta.dir, '..', 'data', 'erpkae.db');
const litestreamConfig = process.env.LITESTREAM_CONFIG ?? '/etc/litestream.yml';
const pingUrl = (process.env.BACKUP_PING_URL ?? '').trim().replace(/\/+$/, '');

function parseOut(argv: string[]): string {
  const index = argv.indexOf('--out');
  if (index === -1) return join(dirname(databasePath), 'backups');
  const value = argv[index + 1];
  if (!value) {
    console.error('--out needs a directory');
    process.exit(2);
  }
  return value;
}

async function ping(suffix: string): Promise<void> {
  if (!pingUrl) return;
  try {
    await fetch(`${pingUrl}${suffix}`, { signal: AbortSignal.timeout(10_000) });
  } catch (error) {
    console.error(`[daily-backup] monitor ping failed: ${error instanceof Error ? error.message : error}`);
  }
}

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is not set`);
  return value;
}

function runBackup(outDir: string): string {
  const result = Bun.spawnSync(
    [
      process.execPath,
      join(import.meta.dir, 'backup.ts'),
      '--out',
      outDir,
      '--keep-daily',
      '7',
      '--keep-monthly',
      '12',
    ],
    { env: process.env, stdout: 'pipe', stderr: 'pipe' }
  );
  const stdout = result.stdout.toString();
  if (result.exitCode !== 0) {
    throw new Error(`local backup failed: ${result.stderr.toString().trim() || stdout.trim()}`);
  }
  // backup.ts prints the backup path as the last line of stdout for wrappers like this one.
  const path = stdout.trimEnd().split('\n').at(-1)?.trim() ?? '';
  if (!path) throw new Error('local backup did not report a file path');
  return path;
}

async function uploadArchive(
  client: S3Client,
  prefix: string,
  backupPath: string
): Promise<{ key: string; bytes: number }[]> {
  const uploaded: { key: string; bytes: number }[] = [];
  for (const file of [backupPath, `${backupPath}.sha256`]) {
    const key = `${prefix}/${basename(file)}`;
    const expected = statSync(file).size;
    const bytes = await client.write(key, Bun.file(file));
    const stored = await client.stat(key);
    if (stored.size !== expected) {
      throw new Error(`upload size mismatch for ${key}: local ${expected}, stored ${stored.size}`);
    }
    uploaded.push({ key, bytes });
  }
  return uploaded;
}

function verifyReplica(): DatabaseReport {
  const dir = mkdtempSync(join(tmpdir(), 'erpkae-replica-'));
  const target = join(dir, 'replica.db');
  try {
    const restore = Bun.spawnSync(
      ['litestream', 'restore', '-config', litestreamConfig, '-o', target, databasePath],
      { env: process.env, stdout: 'pipe', stderr: 'pipe' }
    );
    if (restore.exitCode !== 0) {
      throw new Error(
        `litestream restore failed: ${restore.stderr.toString().trim() || restore.stdout.toString().trim()}`
      );
    }
    const report = verifyDatabaseFile(target);
    if (!report.ok) {
      throw new Error(`restored replica failed verification: ${report.problems.join('; ')}`);
    }
    return report;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

async function main(): Promise<void> {
  const outDir = parseOut(process.argv.slice(2));
  const bucket = requireEnv('LITESTREAM_BUCKET');
  const endpoint = requireEnv('LITESTREAM_ENDPOINT');
  const client = new S3Client({
    accessKeyId: requireEnv('LITESTREAM_ACCESS_KEY_ID'),
    secretAccessKey: requireEnv('LITESTREAM_SECRET_ACCESS_KEY'),
    bucket,
    endpoint,
    region: process.env.LITESTREAM_REGION?.trim() || 'auto',
  });
  const prefix = (process.env.BACKUP_PREFIX?.trim() || 'erpkae-daily').replace(/\/+$/, '');

  const backupPath = runBackup(outDir);
  console.log(JSON.stringify({ step: 'local-backup', ok: true, file: backupPath }));

  // Upload and replica verification are independent: a broken upload must not hide a broken
  // replica, and vice versa. Both always run; any failure fails the run and alerts the monitor.
  const failures: string[] = [];
  const step = async (name: string, run: () => Promise<Record<string, unknown>> | Record<string, unknown>) => {
    try {
      console.log(JSON.stringify({ step: name, ok: true, ...(await run()) }));
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      failures.push(`${name}: ${message}`);
      console.error(JSON.stringify({ step: name, ok: false, error: message }));
    }
  };

  await step('upload', async () => ({ bucket, uploaded: await uploadArchive(client, prefix, backupPath) }));
  await step('replica-verify', () => {
    const replica = verifyReplica();
    return { migrations: replica.migrations, counts: replica.counts };
  });

  if (failures.length > 0) throw new Error(failures.join('; '));
  await ping('');
  console.log(JSON.stringify({ step: 'done', ok: true, file: backupPath }));
}

try {
  await main();
  process.exit(0);
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(JSON.stringify({ step: 'failed', ok: false, error: message }));
  await ping('/fail');
  process.exit(1);
}
