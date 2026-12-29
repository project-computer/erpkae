/**
 * Small in-memory fixed-window limiter for failed attempts (e.g. login).
 * Counts failures per key and reports when the key has reached its limit.
 *
 * Memory is bounded: entries expire after the window and the oldest live entries are evicted
 * when the table is full, so a flood of distinct keys cannot grow the process without limit.
 */
const DEFAULT_MAX_ENTRIES = 50_000;

export class AttemptLimiter {
  private readonly attempts = new Map<string, { count: number; resetAt: number }>();
  private readonly limit: number;
  private readonly windowMs: number;
  private readonly maxEntries: number;

  constructor(limit: number, windowMs: number, maxEntries = DEFAULT_MAX_ENTRIES) {
    this.limit = limit;
    this.windowMs = windowMs;
    this.maxEntries = Math.max(1, maxEntries);
  }

  /** Number of live keys currently tracked (for tests and diagnostics). */
  get size(): number {
    return this.attempts.size;
  }

  /** Seconds until the key may try again, or null when it is not blocked. */
  retryAfterSeconds(key: string, now = Date.now()): number | null {
    const entry = this.attempts.get(key);
    if (!entry) return null;
    if (entry.resetAt <= now) {
      this.attempts.delete(key);
      return null;
    }
    return entry.count >= this.limit ? Math.ceil((entry.resetAt - now) / 1000) : null;
  }

  fail(key: string, now = Date.now()): void {
    const entry = this.attempts.get(key);
    if (entry && entry.resetAt > now) {
      entry.count += 1;
      return;
    }
    if (this.attempts.size >= this.maxEntries) this.makeRoom(now);
    this.attempts.set(key, { count: 1, resetAt: now + this.windowMs });
  }

  reset(key: string): void {
    this.attempts.delete(key);
  }

  /** Frees at least one slot: expired entries first, then the oldest live entries. */
  private makeRoom(now: number): void {
    for (const [key, entry] of this.attempts) {
      if (entry.resetAt <= now) this.attempts.delete(key);
    }
    while (this.attempts.size >= this.maxEntries) {
      const oldest = this.attempts.keys().next().value;
      if (oldest === undefined) break;
      this.attempts.delete(oldest);
    }
  }
}
