import type { ConfigService } from '@nestjs/config';
import { MIN_JWT_SECRET_LENGTH, resolveJwtSecret } from './auth.module.js';

const configWith = (value?: string) =>
  ({ get: vi.fn(() => value) }) as unknown as ConfigService;

describe('resolveJwtSecret', () => {
  it('requires JWT_SECRET instead of using a hardcoded fallback', () => {
    expect(() => resolveJwtSecret(configWith(undefined))).toThrow(
      /JWT_SECRET is required/,
    );
    expect(() => resolveJwtSecret(configWith('   '))).toThrow(
      /JWT_SECRET is required/,
    );
  });

  it('rejects secrets shorter than 32 characters', () => {
    expect(() =>
      resolveJwtSecret(configWith('change-me-in-production')),
    ).toThrow(/at least 32 characters/);
    expect(() => resolveJwtSecret(configWith('a'.repeat(31)))).toThrow(
      /at least 32 characters/,
    );
  });

  it('accepts a 32+ character secret', () => {
    const strong = 'a'.repeat(MIN_JWT_SECRET_LENGTH);
    expect(resolveJwtSecret(configWith(strong))).toBe(strong);
  });

  it('does not echo the secret in the error message', () => {
    let message = '';
    try {
      resolveJwtSecret(configWith('short-secret'));
    } catch (error) {
      message = error instanceof Error ? error.message : '';
    }
    expect(message).not.toContain('short-secret');
  });

  it('returns the configured secret', () => {
    const secret = 'a-strong-secret-that-is-long-enough';
    expect(resolveJwtSecret(configWith(secret))).toBe(secret);
  });
});
