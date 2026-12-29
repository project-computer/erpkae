// Verifies a SQLite database file: a backup, a restored copy, or a stopped database file.
//
//   bun scripts/verify-db.ts <path/to/erpkae.db>
//
// Checks PRAGMA integrity_check and PRAGMA foreign_key_check, confirms the schema migrations table
// and every business table exist, and prints row counts. Exit code 0 only when every check passes.
// Do not run it against a database that another process is writing to while it has a -wal file.

import { Database } from 'bun:sqlite';
import { existsSync, statSync } from 'node:fs';

const COUNTED_TABLES = [
  'projects',
  'tasks',
  'inventory_items',
  'requisitions',
  'users',
  'sessions',
  'audit_log',
];

export interface DatabaseReport {
  ok: boolean;
  path: string;
  sizeBytes: number;
  integrity: string;
  foreignKeyErrors: number;
  migrations: string[];
  counts: Record<string, number>;
  problems: string[];
}

export function verifyDatabaseFile(path: string): DatabaseReport {
  const problems: string[] = [];
  const report: DatabaseReport = {
    ok: false,
    path,
    sizeBytes: 0,
    integrity: 'not checked',
    foreignKeyErrors: 0,
    migrations: [],
    counts: {},
    problems,
  };

  if (!existsSync(path)) {
    problems.push(`file not found: ${path}`);
    return report;
  }
  report.sizeBytes = statSync(path).size;

  let database: Database | null = null;
  try {
    database = new Database(path, { readonly: true });

    const integrityRows = database.query('PRAGMA integrity_check').all() as Record<string, string>[];
    report.integrity =
      integrityRows.map((row) => Object.values(row)[0] ?? '').join('; ') || 'ok';
    if (report.integrity !== 'ok') problems.push(`integrity check failed: ${report.integrity}`);

    report.foreignKeyErrors = (database.query('PRAGMA foreign_key_check').all() as unknown[]).length;
    if (report.foreignKeyErrors > 0) problems.push(`${report.foreignKeyErrors} foreign key violations`);

    const tables = new Set(
      (
        database.query("SELECT name FROM sqlite_master WHERE type = 'table'").all() as {
          name: string;
        }[]
      ).map((row) => row.name)
    );

    if (tables.has('schema_migrations')) {
      report.migrations = (
        database.query('SELECT id FROM schema_migrations ORDER BY id').all() as { id: string }[]
      ).map((row) => row.id);
    } else {
      problems.push('schema_migrations table is missing');
    }

    for (const table of COUNTED_TABLES) {
      if (!tables.has(table)) {
        problems.push(`table ${table} is missing`);
        continue;
      }
      report.counts[table] = (
        database.query(`SELECT COUNT(*) AS count FROM ${table}`).get() as { count: number }
      ).count;
    }
  } catch (error) {
    problems.push(error instanceof Error ? error.message : String(error));
  } finally {
    database?.close();
  }

  report.ok = problems.length === 0;
  return report;
}

if (import.meta.main) {
  const path = process.argv[2];
  if (!path) {
    console.error('Usage: bun scripts/verify-db.ts <path/to/db>');
    process.exit(2);
  }
  const report = verifyDatabaseFile(path);
  console.log(JSON.stringify(report, null, 2));
  if (!report.ok) {
    console.error('Database verification FAILED');
    process.exit(1);
  }
  console.log('Database verification passed');
  process.exit(0);
}
