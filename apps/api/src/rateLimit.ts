/**
 * Small in-memory fixed-window limiter for failed attempts (e.g. login).
 * Counts failures per key and reports when the key has reached its limit.
 */
export class AttemptLimiter {
  private readonly attempts = new Map<string, { count: number; resetAt: number }>();
  private readonly limit: number;
  private readonly windowMs: number;

  constructor(limit: number, windowMs: number) {
    this.limit = limit;
    this.windowMs = windowMs;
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
    if (this.attempts.size > 10_000) this.prune(now);
    const entry = this.attempts.get(key);
    if (!entry || entry.resetAt <= now) {
      this.attempts.set(key, { count: 1, resetAt: now + this.windowMs });
    } else {
      entry.count += 1;
    }
  }

  reset(key: string): void {
    this.attempts.delete(key);
  }

  private prune(now: number): void {
    for (const [key, entry] of this.attempts) {
      if (entry.resetAt <= now) this.attempts.delete(key);
    }
  }
}
