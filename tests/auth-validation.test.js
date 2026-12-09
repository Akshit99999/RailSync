import { describe, expect, it } from 'vitest';
import {
  normalizeEmail,
  safeNextPath,
  validateEmail,
  validateFullName,
  validatePassword,
} from '../lib/auth-validation';

describe('auth validation', () => {
  it('normalizes email addresses', () => {
    expect(normalizeEmail('  User@Example.COM ')).toBe('user@example.com');
  });

  it('rejects malformed emails', () => {
    expect(validateEmail('not-an-email')).toBeTruthy();
    expect(validateEmail('user@example.com')).toBeNull();
  });

  it('requires a plausible full name', () => {
    expect(validateFullName('A')).toBeTruthy();
    expect(validateFullName('Test Passenger')).toBeNull();
  });

  it('enforces password length limits', () => {
    expect(validatePassword('short')).toBeTruthy();
    expect(validatePassword('a'.repeat(73))).toBeTruthy();
    expect(validatePassword('CorrectHorse9')).toBeNull();
  });

  it('only allows local redirect targets', () => {
    expect(safeNextPath('/account')).toBe('/account');
    expect(safeNextPath('https://evil.example')).toBe('/account');
    expect(safeNextPath('//evil.example')).toBe('/account');
    expect(safeNextPath('/\\evil')).toBe('/account');
  });
});
