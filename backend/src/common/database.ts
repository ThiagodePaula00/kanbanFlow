type EnvReader = (key: string) => string | undefined;

/**
 * Schema synchronisation is a development convenience: it can alter or drop
 * columns. It is therefore never enabled in production, even when
 * DB_SYNCHRONIZE is explicitly set, and production schema changes must go
 * through migrations.
 */
export const resolveSynchronize = (read: EnvReader) => {
  if (read('NODE_ENV') === 'production') return false;
  const flag = read('DB_SYNCHRONIZE')?.trim();
  if (flag === undefined || flag === '') return true;
  return flag === 'true';
};
