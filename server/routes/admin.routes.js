/**
 * Admin surface — every route here requires role = admin (Phase 5 builds the
 * dashboard on top). The guard is already in place so a misconfigured front
 * end can never read admin data anonymously.
 */
const express = require('express');
const { requireRole } = require('../middleware/auth');
const stub = require('./_stub');

const router = express.Router();

router.use(requireRole('admin'));

// Inventory
router.get('/cars', stub('Admin inventory list', 5));
router.post('/cars', stub('Creating a vehicle', 5));
router.patch('/cars/:id', stub('Editing a vehicle', 5));
router.patch('/cars/:id/status', stub('Changing a vehicle status', 5));
router.delete('/cars/:id', stub('Removing a vehicle', 5));

// Reservations
router.get('/reservations', stub('Admin reservations', 5));
router.patch('/reservations/:id', stub('Editing a reservation', 5));

// Consignment review
router.get('/sell-submissions', stub('Consignment review queue', 5));
router.patch('/sell-submissions/:id', stub('Verifying a consignment', 5));

// Inquiries and test drives
router.get('/inquiries', stub('Inquiry inbox', 5));
router.patch('/inquiries/:id', stub('Replying to an inquiry', 5));
router.get('/test-drives', stub('Test drive schedule', 5));
router.patch('/test-drives/:id', stub('Updating a test drive', 5));

// Analytics (Chart.js feeds)
router.get('/analytics/summary', stub('Dashboard KPIs', 5));
router.get('/analytics/sales-over-time', stub('Sales over time', 5));
router.get('/analytics/top-brands', stub('Top brands', 5));
router.get('/analytics/funnel', stub('Conversion funnel', 5));
router.get('/analytics/inventory', stub('Inventory breakdown', 5));
router.get('/analytics/conversion', stub('Conversion rate', 5));

module.exports = router;
