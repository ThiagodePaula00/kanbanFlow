import type { CookieOptions } from 'express';

/** Cookie names; the browser never exposes their values to JavaScript. */
export const ACCESS_TOKEN_COOKIE = 'kf_access';
export const REFRESH_TOKEN_COOKIE = 'kf_refresh';

/** Short-lived access token, in seconds (15 minutes). */
export const ACCESS_TOKEN_TTL = 15 * 60;
/** Rolling refresh token, in seconds (30 days), so users stay signed in. */
export const REFRESH_TOKEN_TTL = 30 * 24 * 60 * 60;

const isProduction = () => process.env.NODE_ENV === 'production';

/**
 * `httpOnly` keeps the tokens out of reach of any script (XSS cannot read
 * them), `sameSite=lax` stops other sites from sending them on mutations, and
 * `secure` is enabled whenever the API runs behind HTTPS in production.
 */
export const cookieOptions = (maxAgeSeconds: number): CookieOptions => ({
  httpOnly: true,
  secure: isProduction(),
  sameSite: 'lax',
  path: '/',
  maxAge: maxAgeSeconds * 1000,
});

export const accessCookieOptions = () => cookieOptions(ACCESS_TOKEN_TTL);
export const refreshCookieOptions = () => cookieOptions(REFRESH_TOKEN_TTL);

/** Reads a single cookie from a raw `Cookie` header without extra deps. */
export const readCookie = (
  header: string | string[] | undefined,
  name: string,
): string | null => {
  const raw = Array.isArray(header) ? header[0] : header;
  if (!raw) return null;

  for (const part of raw.split(';')) {
    const separator = part.indexOf('=');
    if (separator === -1) continue;
    if (part.slice(0, separator).trim() !== name) continue;

    const value = part.slice(separator + 1).trim();
    if (!value) return null;
    try {
      return decodeURIComponent(value);
    } catch {
      return value;
    }
  }

  return null;
};
