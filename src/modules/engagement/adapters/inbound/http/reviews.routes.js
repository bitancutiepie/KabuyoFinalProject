/** Reviews — reading published ones is live, writing queues them for moderation. */
const express = require('express');
const { body } = require('express-validator');
const asyncHandler = require('../../../../../shared/infrastructure/http/async-handler.js');
const { ok } = require('../../../../../shared/infrastructure/http/respond.js');
const { AppError } = require('../../../../../shared/infrastructure/http/errors.js');
const { validate } = require('../../../../../shared/infrastructure/http/validate.js');
const engagement = require('../../outbound/persistence/mysql/engagement-repository.js');
const audit = require('../../../../../shared/infrastructure/audit/audit-log.js');
const db = require('../../../../../shared/infrastructure/persistence/mysql/pool.js');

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
router.post(
  '/reviews',
  [
    body('carId').isInt({ min: 1 }).withMessage('Choose a vehicle to review.'),
    body('rating')
      .isInt({ min: 1, max: 5 })
      .withMessage('Give the vehicle a rating from 1 to 5.'),
    body('body')
      .optional({ checkFalsy: true })
      .trim()
      .isLength({ max: 2000 })
      .withMessage('Keep your review under 2000 characters.'),
    body('authorName').optional({ checkFalsy: true }).trim().isLength({ max: 120 }),
  ],
  validate,
  asyncHandler(async (req, res) => {
    // A signed-in review is published under the account's name — the client
    // cannot choose somebody else's name to post under.
    let authorName = String(req.body.authorName || '').trim();

    if (req.user) {
      const account = await db.one('SELECT full_name FROM users WHERE id = ?', [req.user.id]);
      if (account && account.full_name) authorName = account.full_name;
    }

    if (authorName.length < 2) {
      throw AppError.badRequest('Enter the name to publish with.', {
        authorName: 'Enter the name to publish with.',
      });
    }

    const review = await engagement.createReview(
      { ...req.body, authorName, body: req.body.body },
      req.user ? req.user.id : null
    );

    if (req.user) {
      await audit.log(req.user.id, 'review.create', 'reviews', review.id);
    }

    return ok(
      res,
      {
        review: {
          id: review.id,
          status: review.status,
          message: 'Thanks — your review is queued for moderation and appears once approved.',
        },
      },
      201
    );
  })
);

module.exports = router;
