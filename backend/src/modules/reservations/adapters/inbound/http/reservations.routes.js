/**
 * Reservations — the 48-hour hold.
 *
 * Every route here needs a session: a hold belongs to an account, and the
 * buyer's name and phone come from the form but the ownership does not.
 */
const express = require('express');
const { body, param } = require('express-validator');

const asyncHandler = require('../../../../../shared/infrastructure/http/async-handler.js');
const { ok } = require('../../../../../shared/infrastructure/http/respond.js');
const { emitAdminUpdate } = require('../../../../../shared/infrastructure/realtime/admin-events.js');
const { AppError } = require('../../../../../shared/infrastructure/http/errors.js');
const { validate } = require('../../../../../shared/infrastructure/http/validate.js');
const { requireAuth } = require('../../../../../shared/infrastructure/auth/session.js');
const reservations = require('../../outbound/persistence/mysql/reservation-repository.js');
const {
  reserveCar,
  holdPolicy,
} = require('../../../../../bootstrap/dependency-injection/container.js');
const { CONTACT_METHODS } = require('../../../application/use-cases/reserve-car.js');
const users = require('../../../../users/user-repository.js');
const audit = require('../../../../../shared/infrastructure/audit/audit-log.js');
const liveEvents = require('../../../../../shared/infrastructure/events/live-events.js');
const { config } = require('../../../../../shared/infrastructure/config/env.js');

const router = express.Router();

const createRules = [
  body('carId').isInt({ min: 1 }).withMessage('Choose a vehicle to reserve.'),
  // Buyer details default to the signed-in account, so the form only has to
  // send what it actually wants to override.
  body('buyerName')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage('Enter your full name.'),
  body('buyerEmail')
    .optional({ checkFalsy: true })
    .trim()
    .isEmail()
    .withMessage('Enter a valid email address.')
    .isLength({ max: 190 }),
  body('buyerPhone')
    .optional({ checkFalsy: true })
    .trim()
    .custom((value) => {
      if (!/^[0-9+\s()-]+$/.test(value)) {
        throw new Error('Invalid character in mobile number.');
      }
      const digits = value.replace(/\D/g, '');
      if (digits.length < 7 || value.length > 32) {
        throw new Error('Enter a contact number we can reach you on.');
      }
      return true;
    }),
  body('contactMethod')
    .optional({ checkFalsy: true })
    .isIn(CONTACT_METHODS)
    .withMessage('Choose how we should reach you.'),
  body('notes')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 250 })
    .withMessage('Keep notes under 250 characters.'),
];

const idRule = [param('id').isInt({ min: 1 }).withMessage('Unknown reservation.')];

// ── POST /api/reservations ───────────────────────────────────────────────
router.post(
  '/',
  requireAuth,
  createRules,
  validate,
  asyncHandler(async (req, res) => {
    const { carId, contactMethod, notes } = req.body;

    // The signed-in account is the source of truth for the buyer details when
    // the form does not override them — that way a hold can never be parked on
    // somebody else's name by editing the request body.
    const account = await users.findById(req.user.id);
    const buyerName = req.body.buyerName || (account && account.full_name);
    const buyerEmail = String(
      req.body.buyerEmail || (account && account.email) || ''
    ).toLowerCase();
    const buyerPhone = req.body.buyerPhone || (account && account.phone);

    if (!buyerPhone) {
      throw AppError.badRequest('Enter a contact number we can reach you on.', {
        buyerPhone: 'We need a number to schedule the handover.',
      });
    }

    const outcome = await reserveCar({
      carId,
      userId: req.user.id,
      buyer: {
        name: buyerName,
        email: buyerEmail,
        phone: buyerPhone,
        contactMethod: contactMethod || 'phone',
        notes,
      },
      policy: holdPolicy,
    });

    if (!outcome.ok) {
      const code = outcome.code === 'CAR_NOT_FOUND' ? 'CAR_NOT_FOUND' : outcome.code;
      if (code === 'CAR_ALREADY_HELD') {
        throw new AppError(
          'CAR_ALREADY_HELD',
          `Another buyer already holds this vehicle for the next ${config.business.reservationHours} hours.`,
          409
        );
      }
      if (code === 'CAR_UNAVAILABLE') {
        throw new AppError(
          'CAR_UNAVAILABLE',
          'This vehicle is no longer available for reservation.',
          409
        );
      }
      throw new AppError('CAR_NOT_FOUND', 'That vehicle does not exist.', 404);
    }

    const reservation = outcome.reservation;
    await audit.log(
      req.user.id,
      'reservation.create',
      'reservations',
      reservation.id,
      reservation.ref
    );
    liveEvents.broadcast('car:updated', {
      type: 'reserved',
      carId: Number(reservation.carId),
      status: 'reserved',
      expiresAt: reservation.expiresAt || null,
    });
    emitAdminUpdate('reservations');
    return ok(res, { reservation }, 201);
  })
);

// ── GET /api/reservations/me ─────────────────────────────────────────────
router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const [items, counts] = await Promise.all([
      reservations.listForUser(req.user.id),
      reservations.summary(req.user.id),
    ]);
    return ok(res, { items, counts });
  })
);

// ── PATCH /api/reservations/:id/cancel ───────────────────────────────────
router.patch(
  '/:id/cancel',
  requireAuth,
  idRule,
  validate,
  asyncHandler(async (req, res) => {
    const reservation = await reservations.cancel(Number(req.params.id), req.user);
    await audit.log(
      req.user.id,
      'reservation.cancel',
      'reservations',
      reservation.id,
      reservation.ref
    );
    liveEvents.broadcast('car:updated', {
      type: 'released',
      carId: Number(reservation.carId),
      status: 'available',
      expiresAt: null,
    });
    return ok(res, { reservation });
  })
);

// ── PATCH /api/reservations/:id/complete ─────────────────────────────────
router.patch(
  '/:id/complete',
  requireAuth,
  idRule,
  validate,
  asyncHandler(async (req, res) => {
    const reservation = await reservations.complete(Number(req.params.id), req.user);
    await audit.log(
      req.user.id,
      'reservation.complete',
      'reservations',
      reservation.id,
      reservation.ref
    );
    liveEvents.broadcast('car:updated', {
      type: 'sold',
      carId: Number(reservation.carId),
      status: 'sold',
      expiresAt: null,
    });
    return ok(res, { reservation });
  })
);

// ── GET /api/reservations/:ref/receipt ───────────────────────────────────
router.get(
  '/:ref/receipt',
  requireAuth,
  asyncHandler(async (req, res) => {
    const receipt = await reservations.receipt(req.params.ref, req.user);
    if (!receipt) throw AppError.notFound('No reservation matches that reference.');

    return ok(res, { receipt });
  })
);

module.exports = router;
