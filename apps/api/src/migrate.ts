import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Database } from 'bun:sqlite';

/**
 * Versioned schema migrations.
 *
 * Each `migrations/NNN_name.sql` file runs once, in order, inside a transaction, and is
 * recorded in `schema_migrations` with a checksum. Rules:
 * - Never edit a migration that has run anywhere; add a new one instead (the checksum check enforces this).
 * - Migrations only move forward. To undo a change, write another migration.
 * - Keep `PRAGMA` statements out of migration files: SQLite ignores most of them inside a transaction.
 */

export const MIGRATIONS_DIR = join(import.meta.dir, '..', 'migrations');

export interface MigrationResult {
  /** IDs applied by this call, in order. Empty when the database was already up to date. */
  applied: string[];
}

interface Migration {
  id: string;
  sql: string;
  checksum: string;
}

const checksumOf = (sql: string) => createHash('sha256').update(sql).digest('hex');

function loadMigrations(dir: string): Migration[] {
  return readdirSync(dir)
    .filter((file) => file.endsWith('.sql'))
    .map((file) => {
      // Normalise line endings so a migration has the same checksum on Windows and Linux.
      const sql = readFileSync(join(dir, file), 'utf8').replace(/\r\n/g, '\n');
      return { id: file.replace(/\.sql$/, ''), sql, checksum: checksumOf(sql) };
    })
    .sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));
}

/** Applies every pending migration. Throws (and rolls back the failing one) on any error. */
export function migrate(database: Database, dir = MIGRATIONS_DIR): MigrationResult {
  database.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id         TEXT PRIMARY KEY,
      checksum   TEXT NOT NULL,
      applied_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  const recorded = new Map(
    (database.query('SELECT id, checksum FROM schema_migrations').all() as { id: string; checksum: string }[]).map(
      (row) => [row.id, row.checksum]
    )
  );
  const migrations = loadMigrations(dir);

  for (const [id, checksum] of recorded) {
    const migration = migrations.find((candidate) => candidate.id === id);
    if (!migration) throw new Error(`Migration ${id} is recorded in the database but its file is missing`);
    if (migration.checksum !== checksum) {
      throw new Error(
        `Migration ${id} was changed after it was applied. Restore it and add a new migration instead.`
      );
    }
  }

  const applied: string[] = [];
  for (const migration of migrations) {
    if (recorded.has(migration.id)) continue;
    database.transaction(() => {
      database.exec(migration.sql);
      database.query('INSERT INTO schema_migrations (id, checksum) VALUES (?, ?)').run(
        migration.id,
        migration.checksum
      );
    })();
    applied.push(migration.id);
  }
  return { applied };
}

// `bun src/migrate.ts`: apply pending migrations and report the schema state, without starting the server.
if (import.meta.main) {
  const { migrations } = await import('./db');
  if (migrations.applied.length > 0) {
    console.log(`[migrate] applied: ${migrations.applied.join(', ')}`);
  } else {
    console.log('[migrate] database schema is up to date');
  }
  process.exit(0);
}
