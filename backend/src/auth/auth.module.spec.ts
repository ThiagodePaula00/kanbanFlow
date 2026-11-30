import type { ConfigService } from '@nestjs/config';
import { resolveJwtSecret } from './auth.module.js';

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

  it('does not echo the secret in the error message', () => {
    let message = '';
    try {
      resolveJwtSecret(configWith(undefined));
    } catch (error) {
      message = error instanceof Error ? error.message : '';
    }
    expect(message).not.toContain('kanbanflow-dev-secret');
  });

  it('returns the configured secret', () => {
    expect(resolveJwtSecret(configWith('a-strong-secret'))).toBe(
      'a-strong-secret',
    );
  });
});
