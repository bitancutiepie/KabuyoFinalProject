/**
 * HTTP error handlers. AppError itself lives in shared/domain/errors so the
 * domain and application layers never depend on Express.
 */
const { config } = require('../config/env.js');
const { AppError } = require('../../domain/errors.js');

function notFoundHandler(req, res, next) {
  next(new AppError('NOT_FOUND', `No route for ${req.method} ${req.originalUrl}`, 404));
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err && err.code === 'ER_DUP_ENTRY') {
    const isHold = /uq_reservations_active_car/.test(err.message || '');
    return res.status(409).json({
      ok: false,
      error: {
        code: isHold ? 'CAR_ALREADY_HELD' : 'DUPLICATE',
        message: isHold
          ? `Another buyer already holds this vehicle for the next ${config.business.reservationHours} hours.`
          : 'That record already exists.',
      },
    });
  }

  const status = err instanceof AppError ? err.status : 500;
  const code = err instanceof AppError ? err.code : 'INTERNAL_ERROR';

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
