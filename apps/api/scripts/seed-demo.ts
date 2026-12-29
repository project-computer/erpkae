// Loads the demo accounts (password demo1234) and the sample project into an empty database,
// whatever NODE_ENV is. For local demos only: never run it against a database that holds
// real company data, and never in production.
//
//   bun run seed:demo

process.env.SEED_DEMO = 'true'; // must be set before the database module loads

const { isDemoDatabase } = await import('../src/db');

if (isDemoDatabase()) {
  console.log('Demo accounts and sample data are present (password: demo1234).');
} else {
  console.log('Nothing was seeded: the database already holds a project.');
}
process.exit(0);
