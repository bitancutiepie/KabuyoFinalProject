/**
 * Environment loading + validation.
 *
 * Fails fast and loudly: a missing variable should stop the boot with a list
 * of everything wrong, not surface later as "undefined" in a SQL connection.
 */
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '..', '..', '..', '..', '..', '.env') });

const problems = [];

function str(name, fallback) {
  const raw = process.env[name];
  if (raw === undefined || raw === '') {
    if (fallback !== undefined) return fallback;
    problems.push(`${name} is required`);
    return '';
  }
  return raw;
}

function num(name, fallback) {
  const raw = process.env[name];
  if (raw === undefined || raw === '') {
    if (fallback !== undefined) return fallback;
    problems.push(`${name} is required`);
    return 0;
  }
  const parsed = Number(raw);
  if (Number.isNaN(parsed)) {
    problems.push(`${name} must be a number, got "${raw}"`);
    return fallback ?? 0;
  }
  return parsed;
}

function bool(name, fallback) {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  return /^(1|true|yes|on)$/i.test(raw);
}

const config = {
  env: str('NODE_ENV', 'development'),
  port: num('PORT', 5000),

  db: {
    host: str('DB_HOST'),
    port: num('DB_PORT', 3306),
    user: str('DB_USER'),
    password: str('DB_PASSWORD', ''),
    name: str('DB_NAME'),
    ssl: bool('DB_SSL', false),
    sslVerify: bool('DB_SSL_VERIFY', false),
    pool: num('DB_POOL', 5),
    idleMs: num('DB_IDLE_MS', 60000),
  },

  jwt: {
    secret: str('JWT_SECRET'),
    expiresIn: str('JWT_EXPIRES_IN', '7d'),
  },

  cookie: {
    name: str('COOKIE_NAME', 'kabuyo_token'),
    // Lax blocks cross-site POSTs while still letting a normal page load carry
    // the session. `secure` only when the API is served over HTTPS.
    sameSite: 'lax',
    secure: str('NODE_ENV', 'development') === 'production',
    maxAgeMs: 7 * 24 * 60 * 60 * 1000,
  },

  business: {
    reservationHours: num('RESERVATION_HOURS', 48),
    // 2% of the list price, matching the rate reserve.html prints. Kept here so
    // the page, the API and the receipt can never disagree about the number.
    depositRate: num('DEPOSIT_RATE', 0.02),
    commissionRate: num('COMMISSION_RATE', 0.065),
    expirySweepSeconds: num('EXPIRY_SWEEP_SECONDS', 60),
  },

  uploads: {
    dir: str('UPLOAD_DIR', 'backend/src/uploads'),
    maxMb: num('MAX_UPLOAD_MB', 5),
    maxFiles: num('MAX_UPLOAD_FILES', 11),
  },

  corsOrigin: str('CORS_ORIGIN', 'http://localhost:5501'),
};

if (config.jwt.secret && config.jwt.secret.length < 32) {
  problems.push('JWT_SECRET must be at least 32 characters');
}

if (problems.length) {
  const message = [
    'Invalid configuration. Fix these in .env (see .env.example):',
    ...problems.map((p) => `  • ${p}`),
  ].join('\n');
  throw new Error(message);
}

module.exports = { config };
