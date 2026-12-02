type OriginCallback = (
  error: Error | null,
  allow?: boolean,
) => void;

/** Local frontend origins allowed while developing. */
export const DEVELOPMENT_ORIGINS = [
  'http://localhost:3000',
  'http://localhost:3001',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:3001',
];

/** Parses the comma-separated list of browser origins allowed to call the API. */
export const configuredOrigins = () =>
  (process.env.CORS_ORIGINS ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

const isProduction = () => process.env.NODE_ENV === 'production';

/**
 * Development only trusts the local app ports (and any explicitly configured
 * origin); production trusts exactly the configured allowlist.
 */
export const allowedOrigins = () => {
  const configured = configuredOrigins();
  return isProduction()
    ? configured
    : [...new Set([...DEVELOPMENT_ORIGINS, ...configured])];
};

/**
 * Fails fast instead of reflecting arbitrary origins: production deployments
 * must declare their frontend origins explicitly.
 */
export const assertCorsConfigured = () => {
  if (isProduction() && configuredOrigins().length === 0) {
    throw new Error(
      'CORS_ORIGINS must be configured with the allowed frontend origins in production',
    );
  }
};

/**
 * Reads the allowlist on every call so it also works in decorators that are
 * evaluated before ConfigModule loads the .env file (Socket.IO gateways).
 */
export const allowCorsOrigin = (
  origin: string | undefined,
  callback: OriginCallback,
) => {
  // Requests without an Origin header (curl, server-to-server) are not
  // subject to browser CORS and are handled by the authentication layer.
  if (!origin) {
    callback(null, true);
    return;
  }

  if (allowedOrigins().includes(origin)) {
    callback(null, true);
    return;
  }

  callback(new Error('Origin not allowed by CORS'));
};

export const corsOptions = () => {
  assertCorsConfigured();
  // `credentials: true` is required so the browser sends the httpOnly session
  // cookies; it is only ever paired with the explicit allowlist above.
  return { credentials: true, origin: allowCorsOrigin };
};
