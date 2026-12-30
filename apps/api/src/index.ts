import { db } from './db';
import { createApp } from './app';

const app = createApp().listen({
  port: Number(process.env.PORT ?? 3000),
  // Localhost only by default; the reverse proxy or tunnel in front is the only public way in.
  hostname: process.env.HOST ?? '127.0.0.1',
});

console.log(`ERP API running at http://${app.server?.hostname}:${app.server?.port}`);

// Stop cleanly on SIGTERM/SIGINT (deploy, docker stop): stop accepting connections, let in-flight
// requests finish, fold the WAL back into the database file, then exit 0. A second signal or a
// shutdown that hangs force-exits so the supervisor can restart the container.
let shuttingDown = false;
const shutdown = async (signal: string) => {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`[api] ${signal} received, shutting down`);
  const force = setTimeout(() => {
    console.error('[api] shutdown timed out, exiting');
    process.exit(1);
  }, 10_000);
  try {
    await app.stop();
    db.exec('PRAGMA wal_checkpoint(TRUNCATE);');
    db.close();
    clearTimeout(force);
    process.exit(0);
  } catch (error) {
    console.error('[api] shutdown failed', error);
    process.exit(1);
  }
};
process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));
