/** Reservations — Phase 3. */
const express = require('express');
const { requireAuth } = require('../middleware/auth');
const stub = require('./_stub');

const router = express.Router();

router.post('/', requireAuth, stub('Placing a reservation', 3));
router.get('/me', requireAuth, stub('Your reservations', 3));
router.patch('/:id/cancel', requireAuth, stub('Cancelling a reservation', 3));
router.patch('/:id/complete', requireAuth, stub('Completing a reservation', 3));
router.get('/:ref/receipt', requireAuth, stub('Reservation receipts', 3));

module.exports = router;
