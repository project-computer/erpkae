import { createHash, randomBytes, scrypt, scryptSync, timingSafeEqual, type ScryptOptions } from 'node:crypto';
import { promisify } from 'node:util';

const KEYLEN = 64;
const DEFAULT_COST = 16384; // Node's default scrypt N; production and development hashes.
const TEST_COST = 1024; // Only under NODE_ENV=test: keeps hundreds of test logins/seeds fast.
const HASH_PREFIX = 'scrypt';
const MAX_COST = 1 << 20;

// scrypt parameters are stored with each new hash (`scrypt$N$salt$hash`) so a hash can always be
// verified, even when the cost factor used to create it differs from the current environment.
// Legacy `salt:hash` records from before this format are still accepted with the original N=16384.
const optionsFor = (N: number): ScryptOptions => ({ N, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });

const scryptAsync = promisify(scrypt) as (
  password: string | Buffer,
  salt: string | Buffer,
  keylen: number,
  options: ScryptOptions
) => Promise<Buffer>;

const costForNewHash = (): number => (process.env.NODE_ENV === 'test' ? TEST_COST : DEFAULT_COST);

/** Synchronous variant for one-off hashing (seeding, password changes). */
export function hashPassword(password: string): string {
  const N = costForNewHash();
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, KEYLEN, optionsFor(N)).toString('hex');
  return `${HASH_PREFIX}$${N}$${salt}$${hash}`;
}

function parseStoredHash(stored: string): { N: number; salt: string; hash: string } | null {
  if (stored.startsWith(`${HASH_PREFIX}$`)) {
    const [prefix, cost, salt, hash, ...rest] = stored.split('$');
    const N = Number(cost);
    if (
      prefix !== HASH_PREFIX ||
      rest.length > 0 ||
      !Number.isInteger(N) ||
      N < 1024 ||
      N > MAX_COST ||
      (N & (N - 1)) !== 0 ||
      !salt ||
      !hash
    ) {
      return null;
    }
    return { N, salt, hash };
  }
  // Legacy format: `salt:hash` (scrypt N=16384).
  const [salt, hash, ...rest] = stored.split(':');
  if (!salt || !hash || rest.length > 0) return null;
  return { N: DEFAULT_COST, salt, hash };
}

/** Async so concurrent logins do not block the event loop while scrypt runs. */
export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parsed = parseStoredHash(stored);
  if (!parsed) return false;
  const expected = Buffer.from(parsed.hash, 'hex');
  try {
    const actual = await scryptAsync(password, parsed.salt, KEYLEN, optionsFor(parsed.N));
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}

export function newToken(): string {
  return randomBytes(32).toString('hex');
}

/** Sessions are stored and looked up by hash so a leaked database file holds no live tokens. */
export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}
