import { describe, expect, test } from 'bun:test';
import { AttemptLimiter } from '../src/rateLimit';

describe('AttemptLimiter', () => {
  test('blocks a key once the limit is reached and frees it after the window', () => {
    const limiter = new AttemptLimiter(3, 60_000);
    for (let i = 0; i < 3; i++) {
      expect(limiter.retryAfterSeconds('k', 0)).toBeNull();
      limiter.fail('k', 0);
    }
    expect(limiter.retryAfterSeconds('k', 0)).toBe(60);
    expect(limiter.retryAfterSeconds('other', 0)).toBeNull();
    expect(limiter.retryAfterSeconds('k', 60_001)).toBeNull();
    expect(limiter.size).toBe(0);
  });

  test('never grows past its entry cap', () => {
    const limiter = new AttemptLimiter(2, 60_000, 3);
    for (let i = 0; i < 10; i++) limiter.fail(`key-${i}`, 1_000);

    expect(limiter.size).toBe(3);
    // The oldest keys were evicted; the newest ones remain tracked.
    expect(limiter.retryAfterSeconds('key-0', 1_000)).toBeNull();
    limiter.fail('key-9', 1_000);
    expect(limiter.retryAfterSeconds('key-9', 1_000)).toBe(60);
  });

  test('expired entries are pruned before live ones when the table is full', () => {
    const limiter = new AttemptLimiter(2, 60_000, 2);
    limiter.fail('old', 0);
    limiter.fail('fresh', 30_000);
    limiter.fail('new', 60_000); // 'old' has expired and is pruned; 'fresh' is kept

    limiter.fail('fresh', 60_000); // reaches the limit only if 'fresh' survived
    expect(limiter.retryAfterSeconds('fresh', 60_000)).toBe(30);
    expect(limiter.size).toBe(2);
  });
});
