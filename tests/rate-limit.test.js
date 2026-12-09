import { describe, expect, it } from 'vitest';
import { checkRateLimit } from '../lib/rate-limit';

describe('checkRateLimit', () => {
  it('allows requests up to the limit and blocks the next one', () => {
    const key = `test-${Date.now()}-basic`;

    expect(checkRateLimit(key, 2).allowed).toBe(true);
    expect(checkRateLimit(key, 2).allowed).toBe(true);

    const blocked = checkRateLimit(key, 2);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });

  it('tracks separate buckets independently', () => {
    const a = `test-${Date.now()}-a`;
    const b = `test-${Date.now()}-b`;

    expect(checkRateLimit(a, 1).allowed).toBe(true);
    expect(checkRateLimit(a, 1).allowed).toBe(false);
    expect(checkRateLimit(b, 1).allowed).toBe(true);
  });

  it('reports remaining requests', () => {
    const key = `test-${Date.now()}-remaining`;
    expect(checkRateLimit(key, 5).remaining).toBe(4);
    expect(checkRateLimit(key, 5).remaining).toBe(3);
  });
});
