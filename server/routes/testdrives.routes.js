/** Test drive requests — Phase 6. */
const express = require('express');
const stub = require('./_stub');

const router = express.Router();

router.post('/', stub('Test drive requests', 6));

module.exports = router;
