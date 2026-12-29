// Lists or downloads daily archive files from the private bucket (Cloudflare R2), e.g. to
// restore from an archive instead of the Litestream replica.
//
//   bun scripts/fetch-archive.ts --list
//   bun scripts/fetch-archive.ts erpkae-daily/erpkae-20261229-021500.db [--out /data/import]
//
// Downloads the archive and its .sha256 checksum into --out (default /data/import, inside the
// data volume), checking that the objects exist and the downloaded sizes match. Then restore:
//
//   deploy/scripts/restore.sh --archive /data/import/erpkae-20261229-021500.db \
//     --new-prefix erpkae-restored-20261229
//
// Environment: LITESTREAM_BUCKET, LITESTREAM_ENDPOINT, LITESTREAM_REGION,
// LITESTREAM_ACCESS_KEY_ID, LITESTREAM_SECRET_ACCESS_KEY, BACKUP_PREFIX (default erpkae-daily).

import { S3Client } from 'bun';
import { mkdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is not set`);
  return value;
}

function parseArgs(argv: string[]): { list: boolean; key?: string; out: string } {
  const options: { list: boolean; key?: string; out: string } = { list: false, out: '/data/import' };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]!;
    if (arg === '--list') {
      options.list = true;
    } else if (arg === '--out') {
      const value = argv[i + 1];
      if (!value) throw new Error('--out needs a directory');
      options.out = value;
      i++;
    } else if (arg.startsWith('-')) {
      throw new Error(`unknown option: ${arg}`);
    } else if (options.key) {
      throw new Error(`unexpected argument: ${arg}`);
    } else {
      options.key = arg;
    }
  }
  if (!options.list && !options.key) {
    throw new Error('usage: bun scripts/fetch-archive.ts --list | <key> [--out <dir>]');
  }
  return options;
}

async function main(): Promise<void> {
  const options = parseArgs(process.argv.slice(2));
  const client = new S3Client({
    accessKeyId: requireEnv('LITESTREAM_ACCESS_KEY_ID'),
    secretAccessKey: requireEnv('LITESTREAM_SECRET_ACCESS_KEY'),
    bucket: requireEnv('LITESTREAM_BUCKET'),
    endpoint: requireEnv('LITESTREAM_ENDPOINT'),
    region: process.env.LITESTREAM_REGION?.trim() || 'auto',
  });
  const prefix = `${(process.env.BACKUP_PREFIX?.trim() || 'erpkae-daily').replace(/\/+$/, '')}/`;

  if (options.list) {
    const result = await client.list({ prefix });
    const entries = (result.contents ?? [])
      .filter((entry) => entry.key.endsWith('.db'))
      .map((entry) => ({ key: entry.key, size: entry.size ?? 0, lastModified: entry.lastModified ?? '' }))
      .sort((a, b) => a.key.localeCompare(b.key));
    if (entries.length === 0) {
      console.error(`no archives found under ${prefix}`);
      process.exit(1);
    }
    for (const entry of entries) {
      console.log(`${entry.key}\t${entry.size}\t${entry.lastModified}`);
    }
    return;
  }

  const key = options.key!;
  if (!key.startsWith(prefix)) {
    throw new Error(`archive key must start with ${prefix} (use --list to see available archives)`);
  }
  mkdirSync(options.out, { recursive: true });
  for (const suffix of ['', '.sha256']) {
    const objectKey = `${key}${suffix}`;
    const stored = await client.stat(objectKey);
    const bytes = new Uint8Array(await client.file(objectKey).arrayBuffer());
    if (bytes.byteLength !== stored.size) {
      throw new Error(`size mismatch for ${objectKey}: expected ${stored.size}, downloaded ${bytes.byteLength}`);
    }
    const target = join(options.out, objectKey.split('/').at(-1)!);
    writeFileSync(target, bytes);
    if (statSync(target).size !== stored.size) {
      throw new Error(`failed to write ${target} completely`);
    }
    console.log(target);
  }
}

try {
  await main();
  process.exit(0);
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
}
