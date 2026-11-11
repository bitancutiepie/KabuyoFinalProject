/** Reviews — reading is live, posting lands in Phase 6. */
const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { ok } = require('../utils/respond');
const { AppError } = require('../middleware/errors');
const db = require('../config/db');
const stub = require('./_stub');

const router = express.Router();

// GET /api/cars/:id/reviews
router.get(
  '/cars/:id/reviews',
  asyncHandler(async (req, res) => {
    const carId = Number(req.params.id);
    if (!Number.isInteger(carId) || carId <= 0) {
      throw AppError.badRequest('Vehicle id must be a positive integer.');
    }

    const rows = await db.query(
      `SELECT id, author_name, rating, body, created_at
         FROM reviews
        WHERE car_id = ? AND status = 'published'
        ORDER BY created_at DESC
        LIMIT 20`,
      [carId]
    );

    return ok(res, {
      items: rows.map((row) => ({
        id: Number(row.id),
        authorName: row.author_name,
        rating: Number(row.rating),
        body: row.body,
        createdAt: row.created_at,
      })),
    });
  })
);

// POST /api/reviews
router.post('/reviews', stub('Posting a review', 6));

module.exports = router;
