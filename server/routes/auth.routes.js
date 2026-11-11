/**
 * Auth. /me and /logout are live; register and login land in Phase 2.
 */
const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { ok } = require('../utils/respond');
const { clearAuthCookie } = require('../middleware/auth');
const db = require('../config/db');
const stub = require('./_stub');

const router = express.Router();

router.post('/register', stub('Registration', 2));
router.post('/login', stub('Sign in', 2));

router.post(
  '/logout',
  asyncHandler(async (req, res) => {
    clearAuthCookie(res);
    return ok(res, { signedOut: true });
  })
);

// GET /api/auth/me — who is calling, if anyone
router.get(
  '/me',
  asyncHandler(async (req, res) => {
    if (!req.user) return ok(res, { user: null });

    const user = await db.one(
      'SELECT id, full_name, email, phone, role, created_at FROM users WHERE id = ? AND is_active = 1',
      [req.user.id]
    );
    if (!user) {
      clearAuthCookie(res);
      return ok(res, { user: null });
    }

    return ok(res, {
      user: {
        id: Number(user.id),
        fullName: user.full_name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        createdAt: user.created_at,
      },
    });
  })
);

module.exports = router;
