/**
 * Domain error type. Carried in shared/domain so application and adapters can
 * throw typed errors without depending on Express or the HTTP layer.
 */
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

module.exports = { AppError };
