// Runs before every test file (bunfig.toml): the API under test never touches apps/api/data.
import { mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const dir = join(tmpdir(), `erpkae-api-test-${process.pid}`);
mkdirSync(dir, { recursive: true });

process.env.DATABASE_PATH = join(dir, 'test.db');
process.env.NODE_ENV = 'test';
// Start from the plain development behaviour: demo seed on, no bootstrap admin.
delete process.env.SEED_DEMO;
delete process.env.ADMIN_USERNAME;
delete process.env.ADMIN_PASSWORD;
delete process.env.ADMIN_NAME;

// Keep test output readable: the access log is one JSON line per request, and every
// `resetDatabase()` call repeats the start-up messages. (Child processes are not affected.)
const log = console.log;
console.log = (...args: unknown[]) => {
  const first = args.length === 1 ? args[0] : undefined;
  if (typeof first === 'string' && (first.startsWith('{"level":') || first.startsWith('[db]'))) return;
  log(...args);
};

process.on('exit', () => {
  try {
    rmSync(dir, { recursive: true, force: true });
  } catch {
    // Windows may still hold the file at exit; a leftover folder in the temp dir is harmless.
  }
});
