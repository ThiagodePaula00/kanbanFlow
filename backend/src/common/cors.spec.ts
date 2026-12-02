import {
  allowCorsOrigin,
  allowedOrigins,
  assertCorsConfigured,
  configuredOrigins,
  corsOptions,
  DEVELOPMENT_ORIGINS,
} from './cors.js';

const original = {
  NODE_ENV: process.env.NODE_ENV,
  CORS_ORIGINS: process.env.CORS_ORIGINS,
};

const restore = () => {
  if (original.NODE_ENV === undefined) delete process.env.NODE_ENV;
  else process.env.NODE_ENV = original.NODE_ENV;
  if (original.CORS_ORIGINS === undefined) delete process.env.CORS_ORIGINS;
  else process.env.CORS_ORIGINS = original.CORS_ORIGINS;
};

const checkOrigin = (origin: string) => {
  const callback = vi.fn();
  allowCorsOrigin(origin, callback);
  return callback.mock.calls[0] as [Error | null, boolean?];
};

afterEach(restore);

describe('CORS configuration', () => {
  it('parses multiple configured origins', () => {
    process.env.CORS_ORIGINS =
      'https://app.example.com, https://admin.example.com';

    expect(configuredOrigins()).toEqual([
      'https://app.example.com',
      'https://admin.example.com',
    ]);
  });

  it('fails fast in production when no origin is configured', () => {
    process.env.NODE_ENV = 'production';
    delete process.env.CORS_ORIGINS;

    expect(() => assertCorsConfigured()).toThrow(/CORS_ORIGINS/);
    expect(() => corsOptions()).toThrow(/CORS_ORIGINS/);
  });

  it('rejects unlisted origins in production', () => {
    process.env.NODE_ENV = 'production';
    process.env.CORS_ORIGINS = 'https://app.example.com';

    expect(checkOrigin('https://app.example.com')[0]).toBeNull();
    expect(checkOrigin('http://localhost:3001')[0]).toBeInstanceOf(Error);
    expect(checkOrigin('https://evil.example.com')[0]).toBeInstanceOf(Error);
  });

  it('only trusts the local app ports during development', () => {
    process.env.NODE_ENV = 'development';
    delete process.env.CORS_ORIGINS;

    expect(allowedOrigins()).toEqual(expect.arrayContaining(DEVELOPMENT_ORIGINS));
    expect(checkOrigin('http://localhost:3000')[0]).toBeNull();
    expect(checkOrigin('http://localhost:3001')[0]).toBeNull();
    expect(checkOrigin('http://evil.example.com')[0]).toBeInstanceOf(Error);
    expect(checkOrigin('http://localhost:9999')[0]).toBeInstanceOf(Error);
  });

  it('adds configured origins to the development list', () => {
    process.env.NODE_ENV = 'development';
    process.env.CORS_ORIGINS = 'https://app.example.com';

    expect(checkOrigin('https://app.example.com')[0]).toBeNull();
    expect(checkOrigin('https://other.example.com')[0]).toBeInstanceOf(Error);
  });

  it('keeps credentials enabled so the session cookies travel', () => {
    expect(corsOptions().credentials).toBe(true);
  });

  it('allows requests without an Origin header', () => {
    process.env.NODE_ENV = 'production';
    process.env.CORS_ORIGINS = 'https://app.example.com';

    const callback = vi.fn();
    allowCorsOrigin(undefined, callback);

    expect(callback).toHaveBeenCalledWith(null, true);
  });
});
