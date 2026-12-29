// Creates or repairs a staff account directly in the database.
//
//   bun run create-user -- <username> <name> <role> [password]
//
// Use it for the first admin on a fresh database, and when an admin can no longer sign in
// (lost password, deactivated account). If the username already exists the account is updated:
// name and role are replaced, the password is reset, the account is activated and every
// session is signed out. When no password is given, a random one is generated and printed once.
// Run it on the server, against the same DATABASE_PATH as the API.

import { randomBytes } from 'node:crypto';
import { db } from '../src/db';
import { hashPassword } from '../src/auth';
import type { Role } from '../src/types';

const ROLES: readonly Role[] = ['engineer', 'warehouse', 'office', 'admin'];
const USERNAME_PATTERN = /^[a-z0-9._-]{3,32}$/;

const [usernameArg, nameArg, roleArg, passwordArg] = process.argv.slice(2);
const usage =
  'Usage: bun run create-user -- <username> <name> <role: engineer|warehouse|office|admin> [password]';

const username = usernameArg?.trim().toLowerCase();
const role = roleArg as Role;
if (!username || !nameArg?.trim() || !roleArg || !ROLES.includes(role)) {
  console.error(usage);
  process.exit(1);
}
if (!USERNAME_PATTERN.test(username)) {
  console.error('Username must be 3-32 characters: a-z, 0-9, dot, underscore or hyphen.');
  process.exit(1);
}
if (passwordArg !== undefined && passwordArg.length < 8) {
  console.error('Password must be at least 8 characters.');
  process.exit(1);
}

const generated = passwordArg === undefined;
const password = passwordArg ?? randomBytes(12).toString('base64url');
const name = nameArg.trim();
const passwordHash = hashPassword(password);

const existing = db.query('SELECT id FROM users WHERE username = ?').get(username) as
  | { id: string }
  | null;

if (existing) {
  db.query('UPDATE users SET name = ?, role = ?, password_hash = ?, disabled = 0 WHERE id = ?').run(
    name,
    role,
    passwordHash,
    existing.id
  );
  db.query('DELETE FROM sessions WHERE user_id = ?').run(existing.id);
  console.log(`Updated account "${username}" (${role}): password reset, account active, sessions signed out.`);
} else {
  db.query('INSERT INTO users (id, username, name, role, password_hash) VALUES (?, ?, ?, ?, ?)').run(
    `u_${crypto.randomUUID()}`,
    username,
    name,
    role,
    passwordHash
  );
  console.log(`Created account "${username}" (${role}).`);
}

if (generated) {
  console.log(`Password for "${username}": ${password}`);
  console.log('Store it in the company password manager; this is the only time it is shown.');
}

db.close();
