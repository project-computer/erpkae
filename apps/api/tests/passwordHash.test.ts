import { describe, expect, test } from 'bun:test';
import { scryptSync, randomBytes } from 'node:crypto';
import { hashPassword, verifyPassword } from '../src/auth';

describe('password hashes', () => {
  test('new hashes carry their scrypt cost factor (reduced under NODE_ENV=test)', async () => {
    const stored = hashPassword('correct horse battery staple');
    expect(stored).toMatch(/^scrypt\$1024\$[0-9a-f]{32}\$[0-9a-f]{128}$/);
    expect(await verifyPassword('correct horse battery staple', stored)).toBe(true);
    expect(await verifyPassword('wrong password', stored)).toBe(false);
  });

  test('legacy salt:hash records still verify with the original N=16384', async () => {
    const salt = randomBytes(16).toString('hex');
    const hash = scryptSync('legacy-password', salt, 64, { N: 16384, r: 8, p: 1 }).toString('hex');
    const legacy = `${salt}:${hash}`;

    expect(await verifyPassword('legacy-password', legacy)).toBe(true);
    expect(await verifyPassword('other-password', legacy)).toBe(false);
  });

  test('malformed or unknown records are rejected without throwing', async () => {
    for (const stored of ['', 'x', 'salt:', ':hash', 'scrypt$bad$salt$hash', 'scrypt$16384$salt$hash$extra', 'scrypt$999$salt$hash']) {
      expect(await verifyPassword('anything', stored)).toBe(false);
    }
  });
});
