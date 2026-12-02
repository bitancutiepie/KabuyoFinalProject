/**
 * Admin API — everything here is behind requireRole('admin').
 *
 * The dashboard is one page and makes one analytics call on load, so the
 * overview is a single round trip rather than six. The individual chart
 * endpoints stay available (docs/API.md documents them) for anyone wiring a
 * separate view or a Postman demo.
 */
const express = require('express');
const { body, param } = require('express-validator');

const asyncHandler = require('../../shared/infrastructure/http/async-handler.js');
const { ok } = require('../../shared/infrastructure/http/respond.js');
const { AppError } = require('../../shared/infrastructure/http/errors.js');
const { validate } = require('../../shared/infrastructure/http/validate.js');
const { subscribe } = require('../../shared/infrastructure/realtime/admin-events.js');
const { requireRole } = require('../../shared/infrastructure/auth/session.js');
const admin = require('./admin-repository.js');
const reservations = require('../reservations/adapters/outbound/persistence/mysql/reservation-repository.js');
const { sweepExpired } = require('../reservations/adapters/outbound/scheduler/expiry-sweeper.js');
const audit = require('../../shared/infrastructure/audit/audit-log.js');
const db = require('../../shared/infrastructure/persistence/mysql/pool.js');
const liveEvents = require('../../shared/infrastructure/events/live-events.js');

const router = express.Router();

router.use(requireRole('admin'));

router.get('/events', (req, res) => {
  subscribe(req, res);
});

const idRule = [param('id').isInt({ min: 1 }).withMessage('Unknown record.')];

function isValidModelYear(value) {
  const n = Number(value);
  return Number.isInteger(n) && n >= 1950 && n <= new Date().getFullYear() + 1;
}

// ── inventory ────────────────────────────────────────────────────────────
router.get(
  '/cars',
  asyncHandler(async (req, res) => {
    const items = await admin.listCars({
      status: req.query.status,
      brand: req.query.brand,
      q: req.query.q,
      limit: Math.max(1, Math.min(200, Number(req.query.limit) || 100)),
    });
    return ok(res, { items });
  })
);

const carRules = [
  body('stockNo').trim().isLength({ min: 2, max: 24 }).withMessage('Give the car a stock number.'),
  body('brand').trim().isLength({ min: 1, max: 60 }).withMessage('Enter the make.'),
  body('model').trim().isLength({ min: 1, max: 80 }).withMessage('Enter the model.'),
  body('year').custom(isValidModelYear).withMessage('Enter a valid model year.'),
  body('price').isFloat({ min: 10000 }).withMessage('Enter a price of at least ₱10,000.'),
  body('bodyType')
    .isIn(['sedan', 'suv', 'hatchback', 'pickup', 'mpv', 'van', 'coupe', 'wagon'])
    .withMessage('Choose a body type.'),
  body('transmission').optional().isIn(['automatic', 'manual']),
  body('fuel').optional().isIn(['gasoline', 'diesel', 'hybrid', 'electric']),
  body('conditionType').optional().isIn(['used', 'certified']),
  body('assurance').optional().isIn(['160-point', 'clean-title', 'none']),
  body('status').optional().isIn(['available', 'reserved', 'sold', 'hidden']),
  body('mileageKm').optional().isInt({ min: 0 }),
];

const patchCarRules = [
  body('brand').optional().trim().isLength({ min: 1, max: 60 }).withMessage('Enter the make.'),
  body('model').optional().trim().isLength({ min: 1, max: 80 }).withMessage('Enter the model.'),
  body('variant').optional({ values: 'null' }).trim().isLength({ max: 80 }),
  body('year').optional().custom(isValidModelYear).withMessage('Enter a valid model year.'),
  body('price').optional().isFloat({ min: 10000 }).withMessage('Enter a price of at least ₱10,000.'),
  body('bodyType')
    .optional()
    .isIn(['sedan', 'suv', 'hatchback', 'pickup', 'mpv', 'van', 'coupe', 'wagon'])
    .withMessage('Choose a body type.'),
  body('transmission').optional().isIn(['automatic', 'manual']),
  body('fuel').optional().isIn(['gasoline', 'diesel', 'hybrid', 'electric']),
  body('conditionType').optional().isIn(['used', 'certified']),
  body('assurance').optional().isIn(['160-point', 'clean-title', 'none']),
  body('status').optional().isIn(['available', 'reserved', 'sold', 'hidden']),
  body('mileageKm').optional().isInt({ min: 0 }),
  body('color').optional({ values: 'null' }).trim().isLength({ max: 32 }),
  body('cityHub').optional({ values: 'null' }).trim().isLength({ max: 80 }),
  body('badgeText').optional({ values: 'null' }).trim().isLength({ max: 48 }),
  body('description').optional({ values: 'null' }).trim().isLength({ max: 5000 }),
];

router.post(
  '/cars',
  carRules,
  validate,
  asyncHandler(async (req, res) => {
    const car = await admin.createCar(req.body);
    await audit.log(req.user.id, 'car.create', 'cars', car.id, car.stockNo);
    return ok(res, { car }, 201);
  })
);

router.patch(
  '/cars/:id',
  idRule,
  patchCarRules,
  validate,
  asyncHandler(async (req, res) => {
    const existing = await admin.carById(Number(req.params.id));
    if (!existing) throw AppError.notFound('That vehicle does not exist.');

    // Editing stock numbers is how two cars end up sharing one; keep it closed
    // unless the caller really means it.
    if (req.body.stockNo && req.body.stockNo !== existing.stockNo) {
      throw AppError.badRequest('A stock number cannot be changed. Create a new listing instead.', {
        stockNo: 'Stock numbers are permanent.',
      });
    }

    const car = await admin.updateCar(Number(req.params.id), req.body);
    await audit.log(req.user.id, 'car.update', 'cars', car.id, Object.keys(req.body).join(','));
    return ok(res, { car });
  })
);

router.patch(
  '/cars/:id/status',
  idRule,
  [body('status').isIn(['available', 'reserved', 'sold', 'hidden']).withMessage('Unknown status.')],
  validate,
  asyncHandler(async (req, res) => {
    const car = await admin.updateCar(Number(req.params.id), { status: req.body.status });
    if (!car) throw AppError.notFound('That vehicle does not exist.');
    await audit.log(req.user.id, 'car.status', 'cars', car.id, req.body.status);
    return ok(res, { car });
  })
);

router.delete(
  '/cars/:id',
  idRule,
  validate,
  asyncHandler(async (req, res) => {
    const car = await admin.hideCar(Number(req.params.id));
    if (!car) throw AppError.notFound('That vehicle does not exist.');
    await audit.log(req.user.id, 'car.hide', 'cars', car.id, car.stockNo);
    return ok(res, { car, note: 'The listing is hidden, not deleted, so its history survives.' });
  })
);

// ── reservations ─────────────────────────────────────────────────────────
router.get(
  '/reservations',
  asyncHandler(async (req, res) => {
    const items = await admin.listReservations({ status: req.query.status });
    return ok(res, { items });
  })
);

router.patch(
  '/reservations/:id',
  idRule,
  [body('status').isIn(['completed', 'cancelled']).withMessage('Unknown status.')],
  validate,
  asyncHandler(async (req, res) => {
    // Route finalising a hold through the same model the buyer uses, so the car
    // status and the deposit are updated in exactly one place.
    const reservation =
      req.body.status === 'completed'
        ? await reservations.complete(Number(req.params.id), req.user)
        : await reservations.cancel(Number(req.params.id), req.user);

    await audit.log(
      req.user.id,
      'reservation.admin_status',
      'reservations',
      reservation.id,
      req.body.status
    );
    liveEvents.broadcast('car:updated', {
      type: req.body.status === 'completed' ? 'sold' : 'released',
      carId: Number(reservation.carId),
      status: req.body.status === 'completed' ? 'sold' : 'available',
      expiresAt: null,
    });
    return ok(res, { reservation });
  })
);

router.post(
  '/reservations/:id/demo-expire',
  idRule,
  validate,
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const rows = await db.query(
      "SELECT id, car_id, status FROM reservations WHERE id = ? LIMIT 1",
      [id]
    );
    if (!rows.length) {
      throw new AppError('NOT_FOUND', 'Reservation not found.', 404);
    }
    if (rows[0].status !== 'active') {
      throw new AppError('RESERVATION_CLOSED', 'Only active holds can be fast-forwarded.', 409);
    }
    await db.query(
      "UPDATE reservations SET expires_at = DATE_ADD(NOW(), INTERVAL 10 SECOND) WHERE id = ? AND status = 'active'",
      [id]
    );
    const updated = await db.query('SELECT expires_at FROM reservations WHERE id = ? LIMIT 1', [id]);
    const expiresAt = updated[0] && updated[0].expires_at ? new Date(updated[0].expires_at).toISOString() : new Date(Date.now() + 10000).toISOString();

    await audit.log(req.user.id, 'reservation.demo_expire', 'reservations', id, '10s');
    liveEvents.broadcast('car:updated', {
      type: 'hold-expiring',
      carId: Number(rows[0].car_id),
      status: 'reserved',
      expiresAt,
    });
    const t = setTimeout(() => {
      sweepExpired().catch(() => {});
    }, 10500);
    if (t.unref) t.unref();

    return ok(res, { id, carId: Number(rows[0].car_id), expiresAt });
  })
);

router.post(
  '/reservations/sweep',
  asyncHandler(async (req, res) => {
    const released = await sweepExpired();
    if (released > 0) {
      await audit.log(req.user.id, 'reservation.sweep', 'reservations', null, String(released));
    }
    return ok(res, { released });
  })
);

router.post(
  '/reservations/:id/simulate-expiry',
  idRule,
  validate,
  asyncHandler(async (req, res) => {
    const reservation = await admin.simulateReservationExpiry(Number(req.params.id), 10);
    if (!reservation) {
      throw AppError.badRequest('Only active reservations can be simulated.');
    }
    await audit.log(
      req.user.id,
      'reservation.simulate_expiry',
      'reservations',
      reservation.id,
      '10s'
    );
    return ok(res, { reservation });
  })
);

router.post(
  '/demo/reset',
  asyncHandler(async (req, res) => {
    await admin.resetDemoData();
    return ok(res, { reset: true });
  })
);

// ── consignments ─────────────────────────────────────────────────────────
router.get(
  '/sell-submissions',
  asyncHandler(async (req, res) => {
    const items = await admin.listConsignments({ status: req.query.status });
    return ok(res, { items });
  })
);

router.patch(
  '/sell-submissions/:id',
  idRule,
  [
    body('status')
      .isIn(admin.STATUS_SETS.sell_submissions)
      .withMessage('Unknown consignment status.'),
    body('adminNotes').optional({ checkFalsy: true }).trim().isLength({ max: 2000 }),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const changed = await admin.setStatus(
      'sell_submissions',
      Number(req.params.id),
      req.body.status,
      req.body.adminNotes
    );
    if (!changed) throw AppError.notFound('That consignment submission does not exist.');
    await audit.log(
      req.user.id,
      'consignment.status',
      'sell_submissions',
      Number(req.params.id),
      req.body.status
    );
    return ok(res, { updated: true, status: req.body.status });
  })
);

router.delete(
  '/sell-submissions/:id',
  idRule,
  validate,
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const removed = await admin.deleteConsignment(id);
    if (!removed) throw AppError.notFound('That seller request does not exist.');
    await audit.log(req.user.id, 'consignment.delete', 'sell_submissions', id, 'cleaned');
    return ok(res, { deleted: true, id });
  })
);

// ── inquiries ────────────────────────────────────────────────────────────
router.get(
  '/inquiries',
  asyncHandler(async (req, res) => {
    const items = await admin.listInquiries({ status: req.query.status });
    return ok(res, { items });
  })
);

router.patch(
  '/inquiries/:id',
  idRule,
  [body('status').isIn(admin.STATUS_SETS.inquiries).withMessage('Unknown inquiry status.')],
  validate,
  asyncHandler(async (req, res) => {
    const changed = await admin.setStatus('inquiries', Number(req.params.id), req.body.status);
    if (!changed) throw AppError.notFound('That inquiry does not exist.');
    await audit.log(
      req.user.id,
      'inquiry.status',
      'inquiries',
      Number(req.params.id),
      req.body.status
    );
    return ok(res, { updated: true, status: req.body.status });
  })
);

router.delete(
  '/sell-submissions/:id',
  idRule,
  validate,
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const removed = await admin.deleteConsignment(id);
    if (!removed) throw AppError.notFound('That seller request does not exist.');
    await audit.log(req.user.id, 'consignment.delete', 'sell_submissions', id, 'cleaned');
    return ok(res, { deleted: true, id });
  })
);

// ── test drives ──────────────────────────────────────────────────────────
router.get(
  '/test-drives',
  asyncHandler(async (req, res) => {
    const items = await admin.listTestDrives({ status: req.query.status });
    return ok(res, { items });
  })
);

router.patch(
  '/test-drives/:id',
  idRule,
  [body('status').isIn(admin.STATUS_SETS.test_drives).withMessage('Unknown test drive status.')],
  validate,
  asyncHandler(async (req, res) => {
    const changed = await admin.setStatus('test_drives', Number(req.params.id), req.body.status);
    if (!changed) throw AppError.notFound('That test drive request does not exist.');
    await audit.log(
      req.user.id,
      'testdrive.status',
      'test_drives',
      Number(req.params.id),
      req.body.status
    );
    return ok(res, { updated: true, status: req.body.status });
  })
);

router.delete(
  '/sell-submissions/:id',
  idRule,
  validate,
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const removed = await admin.deleteConsignment(id);
    if (!removed) throw AppError.notFound('That seller request does not exist.');
    await audit.log(req.user.id, 'consignment.delete', 'sell_submissions', id, 'cleaned');
    return ok(res, { deleted: true, id });
  })
);

// ── reviews ──────────────────────────────────────────────────────────────
router.get(
  '/reviews',
  asyncHandler(async (req, res) => {
    const items = await admin.listReviews({ status: req.query.status });
    return ok(res, { items });
  })
);

router.patch(
  '/reviews/:id',
  idRule,
  [body('status').isIn(admin.STATUS_SETS.reviews).withMessage('Unknown review status.')],
  validate,
  asyncHandler(async (req, res) => {
    const changed = await admin.setStatus('reviews', Number(req.params.id), req.body.status);
    if (!changed) throw AppError.notFound('That review does not exist.');
    await audit.log(
      req.user.id,
      'review.status',
      'reviews',
      Number(req.params.id),
      req.body.status
    );
    return ok(res, { updated: true, status: req.body.status });
  })
);

router.delete(
  '/sell-submissions/:id',
  idRule,
  validate,
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const removed = await admin.deleteConsignment(id);
    if (!removed) throw AppError.notFound('That seller request does not exist.');
    await audit.log(req.user.id, 'consignment.delete', 'sell_submissions', id, 'cleaned');
    return ok(res, { deleted: true, id });
  })
);

module.exports = router;
