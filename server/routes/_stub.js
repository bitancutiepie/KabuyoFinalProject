/**
 * Placeholder for endpoints whose phase has not landed yet.
 *
 * These return 501 with the standard envelope — deliberately honest, so no
 * one mistakes a stub for working behaviour. docs/API.md lists which routes
 * are live and which are still scheduled.
 */
const { AppError } = require('../middleware/errors');

module.exports = function stub(feature, phase) {
  return function notYet(req, res, next) {
    next(AppError.notImplemented(feature, phase));
  };
};
