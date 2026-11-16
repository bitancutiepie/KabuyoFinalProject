/**
 * Turns express-validator results into a 400 with a field map the forms can
 * highlight directly:  { error: { code, message, fields: { email: "..." } } }
 */
const { validationResult } = require('express-validator');
const { AppError } = require('./errors.js');

function collect(req) {
  const result = validationResult(req);
  if (result.isEmpty()) return null;
  const fields = {};
  for (const issue of result.array()) {
    if (!fields[issue.path]) fields[issue.path] = issue.msg;
  }
  return fields;
}

/** Use after a chain of validators. Throws on failure. */
function validate(req, res, next) {
  const fields = collect(req);
  if (fields) {
    return next(AppError.badRequest('Please correct the highlighted fields.', fields));
  }
  return next();
}

module.exports = { validate, collect };
