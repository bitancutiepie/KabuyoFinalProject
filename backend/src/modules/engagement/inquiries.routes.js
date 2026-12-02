/**
 * Inquiries — the contact form and "ask about this car" on the detail page.
 * Public: a buyer should not have to register to ask a question.
 */
const express = require('express');
const { body } = require('express-validator');

const asyncHandler = require('../../shared/infrastructure/http/async-handler.js');
const { ok } = require('../../shared/infrastructure/http/respond.js');
const { emitAdminUpdate } = require('../../shared/infrastructure/realtime/admin-events.js');
const { validate } = require('../../shared/infrastructure/http/validate.js');
const engagement = require('./engagement-repository.js');
const audit = require('../../shared/infrastructure/audit/audit-log.js');

const router = express.Router();

const rules = [
  body('name').trim().isLength({ min: 2, max: 120 }).withMessage('Enter your name.'),
  body('email')
    .trim()
    .toLowerCase()
    .isEmail()
    .withMessage('Enter a valid email address.')
    .isLength({ max: 190 }),
  body('phone').optional({ checkFalsy: true }).trim().isLength({ max: 32 }),
  body('subject').optional({ checkFalsy: true }).trim().isLength({ max: 160 }),
  body('message')
    .trim()
    .isLength({ min: 10, max: 2000 })
    .withMessage('Tell us a little more — at least 10 characters.'),
  body('carId').optional({ checkFalsy: true }).isInt({ min: 1 }),
  body('type')
    .optional({ checkFalsy: true })
    .isIn(['general', 'price_negotiation', 'test_drive'])
    .withMessage('Unknown inquiry type.'),
];

// ── POST /api/inquiries ──────────────────────────────────────────────────
router.post(
  '/',
  rules,
  validate,
  asyncHandler(async (req, res) => {
    const inquiry = await engagement.createInquiry(req.body, req.user ? req.user.id : null);

    if (req.user) {
      await audit.log(req.user.id, 'inquiry.create', 'inquiries', inquiry.id, inquiry.ref);
    }

    emitAdminUpdate('inquiries');
    return ok(res, { inquiry }, 201);
  })
);

module.exports = router;
