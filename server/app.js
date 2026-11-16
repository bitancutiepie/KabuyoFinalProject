/**
 * Express application.
 *
 * Also serves public/ so the whole product runs from one origin — that keeps
 * cookies first-party and removes CORS from the day-to-day workflow.
 */
const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');

const { config } = require('./config/env');
const db = require('./config/db');
const { attachUser } = require('./middleware/auth');
const { notFoundHandler, errorHandler } = require('./middleware/errors');
const { ok, fail } = require('./utils/respond');
const { uploadDir } = require('./middleware/upload');

const app = express();
app.disable('x-powered-by');

// Hosted platforms (Render, Fly, any managed proxy) terminate TLS in front of
// the app and forward the client address in X-Forwarded-For. Without trusting
// exactly one proxy hop, express-rate-limit refuses to parse that header and
// every rate-limited route fails, and req.secure can never be true.
// Locally nothing sets the header, so this is inert in development.
app.set('trust proxy', 1);

const publicDir = path.resolve(__dirname, '..', 'public');

// ── security & parsing ───────────────────────────────────────────────────
app.use(
  helmet({
    // The site loads fonts, icons and Chart.js from CDNs.
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    crossOriginEmbedderPolicy: false,
  })
);

const allowedOrigins = config.corsOrigin.split(',').map((s) => s.trim()).filter(Boolean);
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
  message: { ok: false, error: { code: 'RATE_LIMITED', message: 'Too many requests. Try again shortly.' } },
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

// ── health ───────────────────────────────────────────────────────────────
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

// ── API ──────────────────────────────────────────────────────────────────
// Rate limiting is skipped under NODE_ENV=test so the smoke suite stays
// deterministic; it is always on in development and production.
if (config.env !== 'test') {
  app.use('/api', apiLimiter);
  app.use('/api/auth/login', authLimiter);
  app.use('/api/auth/register', authLimiter);
}

app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/cars', require('./routes/cars.routes'));
app.use('/api/reservations', require('./routes/reservations.routes'));
app.use('/api/sell-submissions', require('./routes/sell.routes'));
app.use('/api/inquiries', require('./routes/inquiries.routes'));
app.use('/api/test-drives', require('./routes/testdrives.routes'));
app.use('/api/admin', require('./routes/admin.routes'));
app.use('/api', require('./routes/reviews.routes'));

// ── static: uploaded files + the site itself ─────────────────────────────
app.use('/uploads', express.static(uploadDir, { maxAge: '1h' }));

// Hashed-in-name assets (video, png, css, js) never change under a fixed name,
// so they can be cached hard. public/ is ~39 MB with several MP4s; without
// this, every cold visit re-downloads them and free-tier bandwidth (5 GB/mo)
// evaporates in ~130 page views.
app.use(
  '/assets',
  express.static(path.join(publicDir, 'assets'), {
    maxAge: '30d',
    immutable: true,
    fallthrough: true,
  })
);
app.use(express.static(publicDir, { extensions: ['html'], maxAge: '1h' }));

// HTML 404 page for anything that is not an API call.
app.use((req, res, next) => {
  if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) return next();
  if (req.method === 'GET' && req.accepts('html')) {
    return res.status(404).sendFile(path.join(publicDir, '404.html'));
  }
  return next();
});

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
