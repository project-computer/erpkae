import { db } from './db';
import { createApp } from './app';

const app = createApp().listen({
  port: Number(process.env.PORT ?? 3000),
  // Localhost only by default; the reverse proxy or tunnel in front is the only public way in.
  hostname: process.env.HOST ?? '127.0.0.1',
});

console.log(`ERP API running at http://${app.server?.hostname}:${app.server?.port}`);

// Stop cleanly on SIGTERM/SIGINT (deploy, docker stop): finish requests, checkpoint the WAL, exit 0.
// Without handlers a PID 1 process ignores SIGTERM and is killed after the stop timeout instead.
const shutdown = () => {
  app.stop();
  db.close();
  process.exit(0);
};
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
