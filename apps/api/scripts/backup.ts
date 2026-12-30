// Verified SQLite backup.
//
//   bun run db:backup [--out <dir>] [--keep-daily 7] [--keep-monthly 12]
//
// `VACUUM INTO` copies one consistent snapshot, so it is safe while the API is running.
// Never copy erpkae.db by hand instead: with the write-ahead log that can produce a torn copy.
// The copy is then opened, integrity-checked and compared with the source before it is accepted.
// The final line of output is the backup path, so a wrapper can upload it off the server.
//
// Retention: every backup made within the last --keep-daily days is kept, plus the newest backup
// of each of the last --keep-monthly calendar months (the current one included). Everything else
// is deleted together with its .sha256 file; the backup made by this run is never deleted.

import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { Database } from 'bun:sqlite';

const DAY_MS = 24 * 60 * 60 * 1000;
const COUNTED_TABLES = ['projects', 'tasks', 'inventory_items', 'requisitions', 'users', 'audit_log'];
// erpkae-YYYYMMDD-HHMMSS.db, or with a "-2", "-3"... suffix when a later run fell into the same second.
const BACKUP_FILE = /^erpkae-(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})(\d{2})(?:-(\d+))?\.db$/;

interface Options {
  out: string;
  keepDaily: number;
  keepMonthly: number;
}

function parseArgs(argv: string[]): Options {
  const options = { out: undefined as string | undefined, keepDaily: 7, keepMonthly: 12 };
  const numeric: Record<string, 'keepDaily' | 'keepMonthly'> = {
    '--keep-daily': 'keepDaily',
    '--keep-monthly': 'keepMonthly',
  };
  for (let i = 0; i < argv.length; i++) {
    const value = argv[i + 1];
    if (argv[i] === '--out' && value) {
      options.out = value;
      i++;
    } else if (argv[i] in numeric && value) {
      options[numeric[argv[i]]] = Number(value);
      i++;
    } else {
      console.error(`Unknown or incomplete argument: ${argv[i]}`);
      process.exit(2);
    }
  }
  return {
    out: options.out ?? '',
    keepDaily: options.keepDaily,
    keepMonthly: options.keepMonthly,
  };
}

const countRows = (database: Database, table: string) =>
  (database.query(`SELECT COUNT(*) AS count FROM ${table}`).get() as { count: number }).count;

const pad = (n: number) => String(n).padStart(2, '0');

function run(): void {
  const options = parseArgs(process.argv.slice(2));
  if (
    !Number.isInteger(options.keepDaily) ||
    !Number.isInteger(options.keepMonthly) ||
    options.keepDaily < 0 ||
    options.keepMonthly < 0
  ) {
    console.error('--keep-daily and --keep-monthly must be whole numbers of 0 or more');
    process.exit(2);
  }

  const sourcePath = process.env.DATABASE_PATH ?? join(import.meta.dir, '..', 'data', 'erpkae.db');
  const outDir = options.out || join(dirname(sourcePath), 'backups');
  mkdirSync(outDir, { recursive: true });

  const now = new Date();
  const stamp =
    `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}` +
    `-${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}`;
  // Never overwrite an earlier backup: a second run in the same second takes the next free name.
  let target = join(outDir, `erpkae-${stamp}.db`);
  for (let repeat = 2; existsSync(target); repeat++) target = join(outDir, `erpkae-${stamp}-${repeat}.db`);
  const sqlLiteral = `'${target.replace(/\\/g, '/').replace(/'/g, "''")}'`;

  const source = new Database(sourcePath, { readonly: true });
  source.exec('PRAGMA busy_timeout = 5000;');
  const countAll = (database: Database): Record<string, number> =>
    Object.fromEntries(COUNTED_TABLES.map((table) => [table, countRows(database, table)]));
  let verified = true;
  try {
    const versionBefore = (source.query('PRAGMA data_version').get() as { data_version: number }).data_version;
    source.exec(`VACUUM INTO ${sqlLiteral}`);

    const copy = new Database(target, { readonly: true });
    try {
      const integrity = (copy.query('PRAGMA integrity_check').get() as { integrity_check: string })
        .integrity_check;
      if (integrity !== 'ok') {
        console.error(`Backup failed the integrity check: ${integrity}`);
        verified = false;
      }
      const foreignKeyErrors = copy.query('PRAGMA foreign_key_check').all();
      if (foreignKeyErrors.length > 0) {
        console.error(`Backup has ${foreignKeyErrors.length} foreign key violations`);
        verified = false;
      }
      // VACUUM INTO is a consistent point-in-time snapshot. Compare its row counts with the live
      // database only when no other connection committed in between (PRAGMA data_version); a
      // concurrent write is expected on a busy site and does not invalidate the snapshot.
      const expected = countAll(source);
      const actual = countAll(copy);
      const moved = (source.query('PRAGMA data_version').get() as { data_version: number }).data_version !== versionBefore;
      for (const table of COUNTED_TABLES) {
        if (expected[table] === actual[table]) continue;
        if (moved) {
          console.log(
            `Row count for ${table} moved during the snapshot (live ${expected[table]}, backup ${actual[table]}); keeping the point-in-time copy`
          );
        } else {
          console.error(`Row count for ${table} differs (source ${expected[table]}, backup ${actual[table]})`);
          verified = false;
        }
      }
    } finally {
      copy.close();
    }
  } finally {
    source.close();
  }

  if (!verified) {
    rmSync(target, { force: true });
    console.error('Backup discarded because it could not be verified. Run the backup again.');
    process.exit(1);
  }

  const sha256 = createHash('sha256').update(readFileSync(target)).digest('hex');
  writeFileSync(`${target}.sha256`, `${sha256}  ${basename(target)}\n`);

  // Retention, applied to the whole folder.
  const made = basename(target);
  const backups = readdirSync(outDir).flatMap((file) => {
    const match = BACKUP_FILE.exec(file);
    if (!match) return [];
    const [, year, month, day, hour, minute, second, repeat] = match;
    return [
      {
        file,
        time: Date.UTC(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute), Number(second)),
        // Months counted from year 0, so they can simply be compared and subtracted.
        month: Number(year) * 12 + Number(month) - 1,
        // A later run in the same second is the newer backup.
        sequence: Number(repeat ?? 1),
      },
    ];
  });
  backups.sort((a, b) => a.time - b.time || a.sequence - b.sequence);

  const newestOfMonth = new Map<number, string>();
  for (const backup of backups) newestOfMonth.set(backup.month, backup.file);
  const thisMonth = now.getUTCFullYear() * 12 + now.getUTCMonth();

  for (const backup of backups) {
    const withinDays = options.keepDaily > 0 && now.getTime() - backup.time < options.keepDaily * DAY_MS;
    const newestOfKeptMonth =
      options.keepMonthly > 0 &&
      backup.month > thisMonth - options.keepMonthly &&
      newestOfMonth.get(backup.month) === backup.file;
    if (backup.file === made || withinDays || newestOfKeptMonth) continue;
    rmSync(join(outDir, backup.file), { force: true });
    rmSync(join(outDir, `${backup.file}.sha256`), { force: true });
    console.log(`Removed old backup ${backup.file}`);
  }

  const sizeMb = statSync(target).size / 1_048_576;
  console.log(`Backup verified (${sizeMb.toFixed(1)} MB): ${target}`);
  console.log(target);
}

run();
