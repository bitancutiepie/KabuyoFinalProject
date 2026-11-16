/** Public car endpoints — fully live. */
const express = require('express');
const asyncHandler = require('../../../../../shared/infrastructure/http/async-handler.js');
const { ok } = require('../../../../../shared/infrastructure/http/respond.js');
const { AppError } = require('../../../../../shared/infrastructure/http/errors.js');
const cars = require('../../outbound/persistence/mysql/car-repository.js');

const router = express.Router();

function intOrUndefined(value) {
  if (value === undefined || value === '') return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? Math.trunc(n) : undefined;
}

// GET /api/cars
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const result = await cars.list({
      brand: req.query.brand,
      body: req.query.body,
      fuel: req.query.fuel,
      transmission: req.query.transmission,
      assurance: req.query.assurance,
      status: req.query.status,
      minPrice: intOrUndefined(req.query.minPrice),
      maxPrice: intOrUndefined(req.query.maxPrice),
      yearFrom: intOrUndefined(req.query.yearFrom),
      yearTo: intOrUndefined(req.query.yearTo),
      q: req.query.q ? String(req.query.q).trim() : undefined,
      sort: req.query.sort,
      page: intOrUndefined(req.query.page),
      limit: intOrUndefined(req.query.limit),
    });
    return ok(res, result);
  })
);

// GET /api/cars/facets — the filter sidebar counts
router.get(
  '/facets',
  asyncHandler(async (req, res) => ok(res, await cars.facets()))
);

// GET /api/cars/compare?ids=1,2,3
router.get(
  '/compare',
  asyncHandler(async (req, res) => {
    const raw = String(req.query.ids || '').trim();
    if (!raw) throw AppError.badRequest('Pass at least one id, e.g. ?ids=1,2', { ids: 'Required' });

    const ids = raw
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isInteger(n) && n > 0);

    if (!ids.length) throw AppError.badRequest('No valid ids supplied.', { ids: 'Invalid' });
    if (ids.length > 4) throw AppError.badRequest('Compare at most 4 vehicles at a time.');

    const items = await cars.byIds(ids);
    return ok(res, { items, missing: ids.filter((id) => !items.some((c) => c.id === id)) });
  })
);

// GET /api/cars/:id
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw AppError.badRequest('Vehicle id must be a positive integer.');
    }
    const car = await cars.byId(id);
    if (!car) throw AppError.notFound('That vehicle is not in the registry.');
    return ok(res, car);
  })
);

module.exports = router;
