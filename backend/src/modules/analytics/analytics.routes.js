const express = require('express');
const asyncHandler = require('../../shared/infrastructure/http/async-handler.js');
const { ok } = require('../../shared/infrastructure/http/respond.js');
const { requireRole } = require('../../shared/infrastructure/auth/session.js');
const analytics = require('./analytics-repository.js');

const router = express.Router();
router.use(requireRole('admin'));

router.get(
  '/summary',
  asyncHandler(async (req, res) => {
    const [kpis, sales, brands] = await Promise.all([
      analytics.kpis(),
      analytics.salesOverTime(),
      analytics.topBrands(),
    ]);
    const [inventory, bands, funnel] = await Promise.all([
      analytics.inventoryBreakdown(),
      analytics.priceBands(),
      analytics.funnel(),
    ]);
    return ok(res, {
      kpis,
      charts: { sales, topBrands: brands, inventory, priceBands: bands, funnel },
      generatedAt: new Date().toISOString(),
    });
  })
);
router.get(
  '/sales-over-time',
  asyncHandler(async (req, res) => ok(res, { items: await analytics.salesOverTime() }))
);
router.get(
  '/top-brands',
  asyncHandler(async (req, res) => ok(res, { items: await analytics.topBrands() }))
);
router.get(
  '/inventory',
  asyncHandler(async (req, res) => ok(res, { items: await analytics.inventoryBreakdown() }))
);
router.get(
  '/price-bands',
  asyncHandler(async (req, res) => ok(res, { items: await analytics.priceBands() }))
);
router.get(
  '/funnel',
  asyncHandler(async (req, res) => ok(res, await analytics.funnel()))
);
router.get(
  '/conversion',
  asyncHandler(async (req, res) => {
    const funnel = await analytics.funnel();
    return ok(res, { sellThrough: funnel.sellThrough, steps: funnel.steps });
  })
);

module.exports = router;
