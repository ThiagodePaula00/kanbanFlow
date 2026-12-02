import {
  ACCESS_TOKEN_TTL,
  accessCookieOptions,
  cookieOptions,
  readCookie,
  REFRESH_TOKEN_TTL,
  refreshCookieOptions,
} from './auth.cookies.js';

const originalNodeEnv = process.env.NODE_ENV;

afterEach(() => {
  if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
  else process.env.NODE_ENV = originalNodeEnv;
});

describe('readCookie', () => {
  it('finds a cookie among several', () => {
    const header =
      'theme=dark; kf_access=header.payload.signature; kf_refresh=abc';

    expect(readCookie(header, 'kf_access')).toBe('header.payload.signature');
    expect(readCookie(header, 'kf_refresh')).toBe('abc');
  });

  it('returns null when the cookie is missing', () => {
    expect(readCookie('theme=dark', 'kf_access')).toBeNull();
    expect(readCookie(undefined, 'kf_access')).toBeNull();
    expect(readCookie('kf_access=', 'kf_access')).toBeNull();
  });

  it('does not match a cookie whose name merely ends with the target', () => {
    expect(readCookie('x_kf_access=spoofed', 'kf_access')).toBeNull();
  });

  it('decodes URL-encoded values', () => {
    expect(readCookie('kf_refresh=a%3Db', 'kf_refresh')).toBe('a=b');
  });
});

describe('session cookie options', () => {
  it('hides the tokens from JavaScript and scopes them to the API', () => {
    const options = accessCookieOptions();

    expect(options.httpOnly).toBe(true);
    expect(options.sameSite).toBe('lax');
    expect(options.path).toBe('/');
  });

  it('keeps access short and refresh tokens valid for one week', () => {
    expect(accessCookieOptions().maxAge).toBe(ACCESS_TOKEN_TTL * 1000);
    expect(refreshCookieOptions().maxAge).toBe(REFRESH_TOKEN_TTL * 1000);
    expect(REFRESH_TOKEN_TTL).toBe(7 * 24 * 60 * 60);
    expect(REFRESH_TOKEN_TTL).toBeGreaterThan(ACCESS_TOKEN_TTL * 100);
  });

  it('only requires HTTPS in production', () => {
    delete process.env.NODE_ENV;
    expect(cookieOptions(60).secure).toBe(false);

    process.env.NODE_ENV = 'production';
    expect(accessCookieOptions().secure).toBe(true);
    expect(refreshCookieOptions().secure).toBe(true);
  });
});
