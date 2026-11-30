type OriginCallback = (
  error: Error | null,
  allow?: boolean,
) => void;

/** Parses the comma-separated list of browser origins allowed to call the API. */
export const configuredOrigins = () =>
  (process.env.CORS_ORIGINS ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

const isProduction = () => process.env.NODE_ENV === 'production';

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

  if (!isProduction()) {
    // Development keeps reflecting origins so LAN devices and tooling work.
    callback(null, true);
    return;
  }

  if (configuredOrigins().includes(origin)) {
    callback(null, true);
    return;
  }

  callback(new Error('Origin not allowed by CORS'));
};

export const corsOptions = () => {
  assertCorsConfigured();
  return { credentials: true, origin: allowCorsOrigin };
};
