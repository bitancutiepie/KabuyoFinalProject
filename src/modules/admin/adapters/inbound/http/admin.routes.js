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

const asyncHandler = require('../../../../../shared/infrastructure/http/async-handler.js');
const { ok } = require('../../../../../shared/infrastructure/http/respond.js');
const { AppError } = require('../../../../../shared/infrastructure/http/errors.js');
const { validate } = require('../../../../../shared/infrastructure/http/validate.js');
const { requireRole } = require('../../../../../shared/infrastructure/auth/session.js');
const admin = require('../../outbound/persistence/mysql/admin-repository.js');
const audit = require('../../../../../shared/infrastructure/audit/audit-log.js');

const router = express.Router();

router.use(requireRole('admin'));

const idRule = [param('id').isInt({ min: 1 }).withMessage('Unknown record.')];

// ── analytics ────────────────────────────────────────────────────────────
router.get(
  '/analytics/summary',
  asyncHandler(async (req, res) => {
    const [kpis, sales, brands, inventory, bands, funnel] = await Promise.all([
      admin.kpis(),
      admin.salesOverTime(),
      admin.topBrands(),
      admin.inventoryBreakdown(),
      admin.priceBands(),
      admin.funnel(),
    ]);

    return ok(res, {
      kpis,
      charts: { sales, topBrands: brands, inventory, priceBands: bands, funnel },
      generatedAt: new Date().toISOString(),
    });
  })
);

router.get('/analytics/sales-over-time', asyncHandler(async (req, res) => ok(res, { items: await admin.salesOverTime() })));
router.get('/analytics/top-brands', asyncHandler(async (req, res) => ok(res, { items: await admin.topBrands() })));
router.get('/analytics/inventory', asyncHandler(async (req, res) => ok(res, { items: await admin.inventoryBreakdown() })));
router.get('/analytics/price-bands', asyncHandler(async (req, res) => ok(res, { items: await admin.priceBands() })));
router.get('/analytics/funnel', asyncHandler(async (req, res) => ok(res, await admin.funnel())));
router.get(
  '/analytics/conversion',
  asyncHandler(async (req, res) => {
    const funnel = await admin.funnel();
    return ok(res, { sellThrough: funnel.sellThrough, steps: funnel.steps });
  })
);

// ── inventory ────────────────────────────────────────────────────────────
router.get(
  '/cars',
  asyncHandler(async (req, res) => {
    const items = await admin.listCars({
      status: req.query.status,
      brand: req.query.brand,
      q: req.query.q,
      limit: Math.min(200, Number(req.query.limit) || 100),
    });
    return ok(res, { items });
  })
);

const carRules = [
  body('stockNo').trim().isLength({ min: 2, max: 24 }).withMessage('Give the car a stock number.'),
  body('brand').trim().isLength({ min: 1, max: 60 }).withMessage('Enter the make.'),
  body('model').trim().isLength({ min: 1, max: 80 }).withMessage('Enter the model.'),
  body('year').isInt({ min: 1950, max: new Date().getFullYear() + 1 }).withMessage('Enter a valid model year.'),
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
    const reservations = require('../../../../reservations/adapters/outbound/persistence/mysql/reservation-repository.js');
    const reservation =
      req.body.status === 'completed'
        ? await reservations.complete(Number(req.params.id), req.user)
        : await reservations.cancel(Number(req.params.id), req.user);

    await audit.log(req.user.id, 'reservation.admin_status', 'reservations', reservation.id, req.body.status);
    return ok(res, { reservation });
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
    if (!changed) throw AppError.badRequest('Unknown consignment status.');
    await audit.log(req.user.id, 'consignment.status', 'sell_submissions', Number(req.params.id), req.body.status);
    return ok(res, { updated: true, status: req.body.status });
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
    await admin.setStatus('inquiries', Number(req.params.id), req.body.status);
    await audit.log(req.user.id, 'inquiry.status', 'inquiries', Number(req.params.id), req.body.status);
    return ok(res, { updated: true, status: req.body.status });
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
    await admin.setStatus('test_drives', Number(req.params.id), req.body.status);
    await audit.log(req.user.id, 'testdrive.status', 'test_drives', Number(req.params.id), req.body.status);
    return ok(res, { updated: true, status: req.body.status });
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
    await admin.setStatus('reviews', Number(req.params.id), req.body.status);
    await audit.log(req.user.id, 'review.status', 'reviews', Number(req.params.id), req.body.status);
    return ok(res, { updated: true, status: req.body.status });
  })
);

module.exports = router;
