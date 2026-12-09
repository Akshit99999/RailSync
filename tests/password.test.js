import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from '../lib/auth/password';

describe('password hashing', () => {
  it('verifies the original password and rejects another', async () => {
    const hash = await hashPassword('CorrectHorse9');
    expect(hash).not.toBe('CorrectHorse9');
    expect(await verifyPassword('CorrectHorse9', hash)).toBe(true);
    expect(await verifyPassword('WrongHorse9', hash)).toBe(false);
  });

  it('rejects missing hashes', async () => {
    expect(await verifyPassword('anything', null)).toBe(false);
  });
});
