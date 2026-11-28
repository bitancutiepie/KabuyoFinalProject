/**
 * Auth: register, login, logout, me.
 *
 * The session is a JWT in an httpOnly cookie. Login failures are deliberately
 * vague so the endpoint cannot be used to discover which emails exist.
 */
const express = require('express');
const { body } = require('express-validator');

const asyncHandler = require('../../shared/infrastructure/http/async-handler.js');
const { ok } = require('../../shared/infrastructure/http/respond.js');
const { AppError } = require('../../shared/infrastructure/http/errors.js');
const { validate } = require('../../shared/infrastructure/http/validate.js');
const {
  signToken,
  setAuthCookie,
  clearAuthCookie,
} = require('../../shared/infrastructure/auth/session.js');
const users = require('./user-repository.js');
const audit = require('../../shared/infrastructure/audit/audit-log.js');
const db = require('../../shared/infrastructure/persistence/mysql/pool.js');

const router = express.Router();

// Valid 60-character cost-10 bcrypt hash so unknown-email login checks spend the
// exact same work factor as real accounts (prevents timing enumeration).
const DUMMY_PASSWORD_HASH = '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';

const lowercase = (value) =>
  String(value || '')
    .trim()
    .toLowerCase();

const registerRules = [
  body('fullName').trim().isLength({ min: 2, max: 120 }).withMessage('Enter your full name.'),
  body('email')
    .customSanitizer(lowercase)
    .isEmail()
    .withMessage('Enter a valid email address.')
    .isLength({ max: 190 }),
  body('phone')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 32 })
    .withMessage('That phone number is too long.'),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Use at least 8 characters.')
    .isLength({ max: 72 })
    .withMessage('Passwords cannot exceed 72 characters.'),
];

const loginRules = [
  body('email').customSanitizer(lowercase).isEmail().withMessage('Enter a valid email address.'),
  body('password').isString().notEmpty().withMessage('Enter your password.'),
];

// ── POST /api/auth/register ──────────────────────────────────────────────
router.post(
  '/register',
  registerRules,
  validate,
  asyncHandler(async (req, res) => {
    const { fullName, email, phone, password } = req.body;

    const existing = await users.findByEmail(email);
    if (existing) {
      throw new AppError('DUPLICATE', 'An account with that email already exists.', 409, {
        email: 'This email is already registered — sign in instead.',
      });
    }

    let user;
    try {
      user = await users.create({ fullName, email, phone, password });
    } catch (err) {
      // Lost a race with a simultaneous signup.
      if (err.code === 'ER_DUP_ENTRY') {
        throw new AppError('DUPLICATE', 'An account with that email already exists.', 409, {
          email: 'This email is already registered — sign in instead.',
        });
      }
      throw err;
    }

    setAuthCookie(res, signToken(user));
    await audit.log(user.id, 'user.register', 'users', user.id);

    return ok(res, { user: users.toPublic(user) }, 201);
  })
);

// ── POST /api/auth/login ─────────────────────────────────────────────────
router.post(
  '/login',
  loginRules,
  validate,
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    const user = await users.findByEmail(email);
    // Always run a bcrypt comparison, even when the email is unknown, so the
    // response time does not reveal whether an account exists.
    const hash = user ? user.password_hash : DUMMY_PASSWORD_HASH;
    const passwordMatches = await users.verifyPassword(password, hash);

    if (!user || !passwordMatches || !user.is_active) {
      throw new AppError('UNAUTHORIZED', 'Invalid email or password.', 401);
    }

    setAuthCookie(res, signToken(user));
    await users.touchLogin(user.id);
    await audit.log(user.id, 'user.login', 'users', user.id);

    return ok(res, { user: users.toPublic(user) });
  })
);

// ── POST /api/auth/logout ────────────────────────────────────────────────
router.post(
  '/logout',
  asyncHandler(async (req, res) => {
    if (req.user) await audit.log(req.user.id, 'user.logout', 'users', req.user.id);
    clearAuthCookie(res);
    return ok(res, { signedOut: true });
  })
);

// ── GET /api/auth/me ─────────────────────────────────────────────────────
router.get(
  '/me',
  asyncHandler(async (req, res) => {
    if (!req.user) return ok(res, { user: null });

    const user = await db.one(
      'SELECT id, full_name, email, phone, role, is_active, created_at FROM users WHERE id = ? AND is_active = 1',
      [req.user.id]
    );

    if (!user) {
      clearAuthCookie(res);
      return ok(res, { user: null });
    }

    return ok(res, { user: users.toPublic(user) });
  })
);

module.exports = router;
