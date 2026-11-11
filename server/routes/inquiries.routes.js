/** Contact form + price negotiation — Phase 6. */
const express = require('express');
const stub = require('./_stub');

const router = express.Router();

router.post('/', stub('Inquiries', 6));

module.exports = router;
