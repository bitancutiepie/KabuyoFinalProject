/**
 * Express application.
 *
 * Also serves frontend/ so the whole product runs from one origin — that keeps
 * cookies first-party and removes CORS from the day-to-day workflow.
 */
const path = require('path');
const fs = require('fs');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');

const { config } = require('./shared/infrastructure/config/env.js');
const db = require('./shared/infrastructure/persistence/mysql/pool.js');
const { attachUser } = require('./shared/infrastructure/auth/session.js');
const { notFoundHandler, errorHandler } = require('./shared/infrastructure/http/errors.js');
const { ok, fail } = require('./shared/infrastructure/http/respond.js');
const { uploadDir } = require('./shared/infrastructure/http/upload.js');
const liveEvents = require('./shared/infrastructure/events/live-events.js');

const app = express();
app.disable('x-powered-by');

// Hosted platforms (Render, Fly, any managed proxy) terminate TLS in front of
// the app and forward the client address in X-Forwarded-For. Without trusting
// exactly one proxy hop, express-rate-limit refuses to parse that header and
// every rate-limited route fails, and req.secure can never be true.
// Locally nothing sets the header, so this is inert in development.
app.set('trust proxy', 1);

const frontendDir = path.resolve(__dirname, '..', '..', 'frontend');

// ── security & parsing ───────────────────────────────────────────────────
app.use(
  helmet({
    // The site loads fonts, icons and Chart.js from CDNs.
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    crossOriginEmbedderPolicy: false,
  })
);

const allowedOrigins = config.corsOrigin
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true); // curl, Postman, same-origin
      return callback(null, allowedOrigins.includes(origin) || allowedOrigins.includes('*'));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false, limit: '1mb' }));
app.use(cookieParser());
if (config.env !== 'test') {
  app.use(morgan(config.env === 'production' ? 'combined' : 'dev'));
}
app.use(attachUser);

// ── rate limiting ────────────────────────────────────────────────────────
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 600,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    ok: false,
    error: { code: 'RATE_LIMITED', message: 'Too many requests. Try again shortly.' },
  },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    ok: false,
    error: { code: 'RATE_LIMITED', message: 'Too many sign-in attempts. Try again in 15 minutes.' },
  },
});

// ── health & config ───────────────────────────────────────────────────────
app.get('/api/health', async (req, res) => {
  try {
    const ping = await db.ping();
    return ok(res, {
      status: 'ok',
      uptimeSeconds: Math.round(process.uptime()),
      database: {
        reachable: true,
        latencyMs: ping.ms,
        host: config.db.host,
        name: config.db.name,
        tls: config.db.ssl,
      },
    });
  } catch (err) {
    return fail(res, 503, 'DATABASE_UNAVAILABLE', `Database unreachable: ${err.message}`);
  }
});

app.get('/api/config', (req, res) => {
  return ok(res, {
    business: {
      reservationHours: config.business.reservationHours,
      depositRate: config.business.depositRate,
      commissionRate: config.business.commissionRate,
    },
  });
});

app.get('/api/events', liveEvents.sseHandler);

// ── API ──────────────────────────────────────────────────────────────────
// Rate limiting is skipped under NODE_ENV=test so the smoke suite stays
// deterministic; it is always on in development and production.
if (config.env !== 'test') {
  app.use('/api', apiLimiter);
  app.use('/api/auth/login', authLimiter);
  app.use('/api/auth/register', authLimiter);
}

app.use('/api/auth', require('./modules/users/auth.routes.js'));
app.use('/api/cars', require('./modules/cars/cars.routes.js'));
app.use(
  '/api/reservations',
  require('./modules/reservations/adapters/inbound/http/reservations.routes.js')
);
app.use('/api/sell-submissions', require('./modules/consignments/sell.routes.js'));
app.use('/api/inquiries', require('./modules/engagement/inquiries.routes.js'));
app.use('/api/test-drives', require('./modules/engagement/testdrives.routes.js'));
app.use('/api/admin/analytics', require('./modules/analytics/analytics.routes.js'));
app.use('/api/admin', require('./modules/admin/admin.routes.js'));
app.use('/api', require('./modules/engagement/reviews.routes.js'));

// ── static: uploaded files + the site itself ─────────────────────────────
app.use('/uploads', express.static(uploadDir, { maxAge: '1h' }));

const isDev = config.env !== 'production';

// Cache static image/video assets cleanly so showroom cutouts load fast on repeat
// visits while still allowing conditional ETag revalidation in development.
app.use(
  '/assets',
  express.static(path.join(frontendDir, 'assets'), {
    maxAge: isDev ? '10m' : '30d',
    immutable: !isDev,
    etag: true,
    lastModified: true,
    fallthrough: true,
  })
);

// Fallback for legacy flat asset URLs (e.g. /assets/car-innova.png -> /assets/cars/car-innova.png)
const ASSET_SUBDIRS = ['cars', 'details', 'media', 'testimonials', 'ui', 'logos'];
app.get('/assets/:file', async (req, res, next) => {
  const filename = req.params.file;
  if (
    !filename ||
    filename !== path.basename(filename) ||
    filename.includes('..') ||
    filename.includes('/') ||
    filename.includes('\\')
  ) {
    return next();
  }
  for (const sub of ASSET_SUBDIRS) {
    const dir = path.join(frontendDir, 'assets', sub);
    const candidate = path.join(dir, filename);
    try {
      await fs.promises.access(candidate, fs.constants.R_OK);
      return res.sendFile(filename, { root: dir, dotfiles: 'deny' });
    } catch {
      // Try next subdirectory
    }
  }
  return next();
});
app.use(
  express.static(frontendDir, {
    extensions: ['html'],
    maxAge: isDev ? 0 : '1h',
    setHeaders: (res) => {
      if (isDev) {
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      }
    },
  })
);

// HTML 404 page for anything that is not an API call.
app.use((req, res, next) => {
  if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) return next();
  if (req.method === 'GET' && req.accepts('html')) {
    return res.status(404).sendFile(path.join(frontendDir, '404.html'));
  }
  return next();
});

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
