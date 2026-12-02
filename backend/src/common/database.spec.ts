import { resolveSynchronize } from './database.js';

const reader = (env: Record<string, string | undefined>) => (key: string) =>
  env[key];

describe('resolveSynchronize', () => {
  it('never synchronises the schema in production', () => {
    expect(
      resolveSynchronize(
        reader({ NODE_ENV: 'production', DB_SYNCHRONIZE: 'true' }),
      ),
    ).toBe(false);
  });

  it('defaults to synchronising outside production', () => {
    expect(resolveSynchronize(reader({ NODE_ENV: 'development' }))).toBe(true);
    expect(resolveSynchronize(reader({}))).toBe(true);
  });

  it('honours an explicit flag outside production', () => {
    expect(
      resolveSynchronize(
        reader({ NODE_ENV: 'development', DB_SYNCHRONIZE: 'false' }),
      ),
    ).toBe(false);
    expect(
      resolveSynchronize(
        reader({ NODE_ENV: 'development', DB_SYNCHRONIZE: 'true' }),
      ),
    ).toBe(true);
  });
});
