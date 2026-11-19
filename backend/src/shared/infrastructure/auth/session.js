/**
 * JWT in an httpOnly cookie.
 *
 * The token never touches JavaScript, so an XSS bug cannot lift a session.
 * `attachUser` runs on every request and populates req.user when a valid
 * cookie is present; routes then decide whether that is enough.
 */
const jwt = require('jsonwebtoken');
const { config } = require('../config/env.js');
const { AppError } = require('../http/errors.js');

function signToken(user) {
  return jwt.sign(
    { sub: user.id, role: user.role, email: user.email },
    config.jwt.secret,
    { expiresIn: config.jwt.expiresIn }
  );
}

function setAuthCookie(res, token) {
  res.cookie(config.cookie.name, token, {
    httpOnly: true,
    sameSite: config.cookie.sameSite,
    secure: config.cookie.secure,
    maxAge: config.cookie.maxAgeMs,
    path: '/',
  });
}

function clearAuthCookie(res) {
  res.clearCookie(config.cookie.name, {
    httpOnly: true,
    sameSite: config.cookie.sameSite,
    secure: config.cookie.secure,
    path: '/',
  });
}

/** Every request: decode the cookie if present. Never throws. */
function attachUser(req, res, next) {
  req.user = null;
  const token = req.cookies ? req.cookies[config.cookie.name] : null;
  if (!token) return next();

  try {
    const payload = jwt.verify(token, config.jwt.secret);
    req.user = { id: Number(payload.sub), role: payload.role, email: payload.email };
  } catch {
    // Expired or tampered token: treat as anonymous, and clear the cookie so
    // the browser stops sending it.
    clearAuthCookie(res);
  }
  return next();
}

function requireAuth(req, res, next) {
  if (!req.user) return next(AppError.unauthorized());
  return next();
}

function requireRole(role) {
  return function guard(req, res, next) {
    if (!req.user) return next(AppError.unauthorized());
    if (req.user.role !== role) return next(AppError.forbidden());
    return next();
  };
}

module.exports = {
  signToken,
  setAuthCookie,
  clearAuthCookie,
  attachUser,
  requireAuth,
  requireRole,
};
