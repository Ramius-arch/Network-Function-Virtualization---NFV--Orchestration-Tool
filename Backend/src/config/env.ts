export const getJwtSecret = (): string => {
  const secret = process.env.JWT_SECRET;
  if (secret && secret.trim().length > 0) {
    return secret;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET environment variable must be configured in production.');
  }
  return 'dev-only-jwt-secret-change-in-production';
};

export const getCorsOrigins = (): string[] | boolean => {
  const raw = process.env.CORS_ORIGIN;
  if (!raw || raw.trim() === '') {
    return process.env.NODE_ENV === 'production' ? false : true;
  }
  if (raw.trim() === '*') {
    return true;
  }
  return raw
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
};
