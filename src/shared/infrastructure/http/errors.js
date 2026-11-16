/**
 * Error types + the single handler that turns anything thrown into the
 * documented envelope:
 *   { ok: false, error: { code, message, fields? } }
 */
const { config } = require('../config/env.js');

class AppError extends Error {
  constructor(code, message, status = 400, fields) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.status = status;
    this.fields = fields;
  }

  static badRequest(message, fields) {
    return new AppError('BAD_REQUEST', message, 400, fields);
  }
  static unauthorized(message = 'Sign in to continue.') {
    return new AppError('UNAUTHORIZED', message, 401);
  }
  static forbidden(message = 'You do not have access to this resource.') {
    return new AppError('FORBIDDEN', message, 403);
  }
  static notFound(message = 'Not found.') {
    return new AppError('NOT_FOUND', message, 404);
  }
  static conflict(code, message) {
    return new AppError(code, message, 409);
  }
  static notImplemented(feature, phase) {
    return new AppError(
      'NOT_IMPLEMENTED',
      `${feature} is not available yet — scheduled for Phase ${phase}. See docs/API.md.`,
      501
    );
  }
}

function notFoundHandler(req, res, next) {
  next(new AppError('NOT_FOUND', `No route for ${req.method} ${req.originalUrl}`, 404));
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  // Duplicate key — the database caught something the app should have caught.
  if (err && err.code === 'ER_DUP_ENTRY') {
    const isHold = /uq_reservations_active_car/.test(err.message || '');
    return res.status(409).json({
      ok: false,
      error: {
        code: isHold ? 'CAR_ALREADY_HELD' : 'DUPLICATE',
        message: isHold
          ? 'Another buyer already holds this vehicle for the next 48 hours.'
          : 'That record already exists.',
      },
    });
  }

  const status = err instanceof AppError ? err.status : 500;
  const code = err instanceof AppError ? err.code : 'INTERNAL_ERROR';

  // 501 is a deliberate "not built yet", not a crash — keep the log quiet.
  if (status >= 500 && code !== 'NOT_IMPLEMENTED') {
    console.error(`[${req.method} ${req.originalUrl}]`, err);
  }

  const body = {
    ok: false,
    error: {
      code,
      message:
        status >= 500 && config.env === 'production'
          ? 'Something went wrong on our side.'
          : err.message || 'Unexpected error.',
    },
  };
  if (err.fields) body.error.fields = err.fields;

  return res.status(status).json(body);
}

module.exports = { AppError, notFoundHandler, errorHandler };
