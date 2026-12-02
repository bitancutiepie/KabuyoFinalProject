/**
 * Test drive requests. Public, like inquiries — the showroom page asks for a
 * name and a phone number, not a password.
 */
const express = require('express');
const { body } = require('express-validator');

const asyncHandler = require('../../shared/infrastructure/http/async-handler.js');
const { ok } = require('../../shared/infrastructure/http/respond.js');
const { validate } = require('../../shared/infrastructure/http/validate.js');
const engagement = require('./engagement-repository.js');
const audit = require('../../shared/infrastructure/audit/audit-log.js');
const { emitAdminUpdate } = require('../../shared/infrastructure/realtime/admin-events.js');

const router = express.Router();

const rules = [
  body('name').trim().isLength({ min: 2, max: 120 }).withMessage('Enter your name.'),
  body('email')
    .trim()
    .toLowerCase()
    .isEmail()
    .withMessage('Enter a valid email address.')
    .isLength({ max: 190 }),
  body('phone')
    .trim()
    .isLength({ min: 7, max: 32 })
    .withMessage('Enter a number we can reach you on.'),
  body('carId').optional({ checkFalsy: true }).isInt({ min: 1 }),
  body('preferredDate')
    .optional({ checkFalsy: true })
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage('Use a date like 2026-12-01.')
    .isISO8601()
    .withMessage('Use a date like 2026-12-01.')
    .custom((value) => {
      if (String(value) < engagement.TODAY()) {
        throw new Error('Pick a date in the future.');
      }
      return true;
    }),
  body('preferredTime').optional({ checkFalsy: true }).trim().isLength({ max: 24 }),
  body('location').optional({ checkFalsy: true }).trim().isLength({ max: 160 }),
  body('notes').optional({ checkFalsy: true }).trim().isLength({ max: 1000 }),
];

// ── POST /api/test-drives ────────────────────────────────────────────────
router.post(
  '/',
  rules,
  validate,
  asyncHandler(async (req, res) => {
    const testDrive = await engagement.createTestDrive(req.body, req.user ? req.user.id : null);

    if (req.user) {
      await audit.log(req.user.id, 'testdrive.create', 'test_drives', testDrive.id, testDrive.ref);
    }

    emitAdminUpdate('testdrives');
    return ok(res, { testDrive }, 201);
  })
);

module.exports = router;
