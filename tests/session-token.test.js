import { describe, expect, it } from 'vitest';
import { hashSessionToken } from '../lib/auth/token';

describe('session tokens', () => {
  it('stores a stable SHA-256 digest instead of the token', () => {
    const token = 'a-test-session-token';
    const hash = hashSessionToken(token);
    expect(hash).toHaveLength(64);
    expect(hash).not.toContain(token);
    expect(hashSessionToken(token)).toBe(hash);
    expect(hashSessionToken('another')).not.toBe(hash);
  });
});
