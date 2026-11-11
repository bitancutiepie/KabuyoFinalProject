/** Consignment submissions — Phase 4. */
const express = require('express');
const { requireAuth } = require('../middleware/auth');
const stub = require('./_stub');

const router = express.Router();

router.post('/', stub('Consignment submissions', 4));
router.get('/me', requireAuth, stub('Your consignment submissions', 4));
router.get('/:ref', stub('A single consignment submission', 4));

module.exports = router;
