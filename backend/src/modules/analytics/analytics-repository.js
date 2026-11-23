/**
 * Admin queries: analytics, inventory management and the work queues.
 *
 * Everything here is behind `requireRole('admin')`. The analytics numbers come
 * from the SQL views (v_funnel, v_inventory_status, v_top_brands, v_price_bands,
 * v_sales_by_month) so the dashboard and the database can never disagree about
 * what a "sale" or a "listing" is.
 */
const db = require('../../shared/infrastructure/persistence/mysql/pool.js');
const L = require('../../shared/presentation/labels.js');
const {
  computeAtv,
  computeSellThrough,
  computeFunnelRates,
} = require('../../shared/domain/analytics.js');

/* ── analytics ─────────────────────────────────────────────────────────── */

async function kpis() {
  const [row] = await db.query(`
    SELECT
      (SELECT COUNT(*) FROM cars WHERE status <> 'hidden')                       AS listed,
      (SELECT COUNT(*) FROM cars WHERE status = 'available')                     AS available,
      (SELECT COUNT(*) FROM cars WHERE status = 'reserved')                      AS reserved,
      (SELECT COUNT(*) FROM cars WHERE status = 'sold')                          AS sold,
      (SELECT COALESCE(SUM(price), 0) FROM cars WHERE status = 'available')      AS available_value,
      (SELECT COUNT(*) FROM reservations WHERE status = 'active')                AS active_holds,
      (SELECT COUNT(*) FROM reservations WHERE status = 'completed')             AS completed_sales,
      (SELECT COALESCE(SUM(price), 0) FROM cars c
         JOIN reservations r ON r.car_id = c.id AND r.status = 'completed')      AS revenue,
      (SELECT COALESCE(SUM(deposit_amount), 0) FROM reservations
         WHERE status = 'active')                                               AS deposits_held,
      (SELECT COUNT(*) FROM inquiries WHERE status = 'new')                      AS new_inquiries,
      (SELECT COUNT(*) FROM test_drives WHERE status = 'requested')               AS new_test_drives,
      (SELECT COUNT(*) FROM sell_submissions WHERE status = 'pending')            AS pending_consignments,
      (SELECT COUNT(*) FROM reviews WHERE status = 'pending')                     AS pending_reviews
  `);

  const completedSales = Number(row.completed_sales);
  const revenue = Number(row.revenue);
  const atv = computeAtv(revenue, completedSales);
  const listed = Number(row.listed);
  const sold = Number(row.sold);
  const sellThrough = computeSellThrough(sold, listed);

  return {
    listed,
    available: Number(row.available),
    reserved: Number(row.reserved),
    sold,
    availableValue: Number(row.available_value),
    availableValueLabel: L.peso(row.available_value),
    activeHolds: Number(row.active_holds),
    depositsHeld: Number(row.deposits_held),
    depositsHeldLabel: L.peso(row.deposits_held),
    completedSales,
    revenue,
    revenueLabel: L.peso(revenue),
    atv,
    atvLabel: L.peso(atv),
    sellThrough,
    sellThroughLabel: sellThrough.toFixed(1) + '%',
    newInquiries: Number(row.new_inquiries),
    newTestDrives: Number(row.new_test_drives),
    pendingConsignments: Number(row.pending_consignments),
    pendingReviews: Number(row.pending_reviews),
  };
}

async function salesOverTime() {
  const rows = await db.query(
    'SELECT month, deals, revenue FROM v_sales_by_month ORDER BY month ASC'
  );
  return rows.map((row) => ({
    month: row.month,
    deals: Number(row.deals),
    revenue: Number(row.revenue),
    revenueLabel: L.peso(row.revenue),
  }));
}

async function topBrands() {
  const rows = await db.query(
    'SELECT brand, listings, available, avg_price FROM v_top_brands ORDER BY listings DESC, brand ASC'
  );
  return rows.map((row) => ({
    brand: row.brand,
    listings: Number(row.listings),
    available: Number(row.available),
    avgPrice: Number(row.avg_price),
    avgPriceLabel: L.peso(row.avg_price),
  }));
}

async function inventoryBreakdown() {
  const rows = await db.query(
    'SELECT status, listings, stock_value, avg_price FROM v_inventory_status ORDER BY listings DESC'
  );
  return rows.map((row) => ({
    status: row.status,
    label: L.STATUS[row.status] || row.status,
    listings: Number(row.listings),
    stockValue: Number(row.stock_value),
    stockValueLabel: L.peso(row.stock_value),
    avgPrice: Number(row.avg_price),
  }));
}

async function priceBands() {
  const rows = await db.query('SELECT band, listings FROM v_price_bands');
  return rows.map((row) => ({ band: row.band, listings: Number(row.listings) }));
}

async function funnel() {
  const [row] = await db.query('SELECT * FROM v_funnel');
  const steps = [
    { key: 'inventory_listed', label: 'Vehicles listed', value: Number(row.inventory_listed) },
    { key: 'inquiries', label: 'Inquiries', value: Number(row.inquiries) },
    { key: 'test_drives', label: 'Test drives', value: Number(row.test_drives) },
    { key: 'reservations', label: 'Reservations', value: Number(row.reservations) },
    { key: 'completed_sales', label: 'Completed sales', value: Number(row.completed_sales) },
  ];

  const withRates = computeFunnelRates(steps);
  const listed = steps[0].value;
  const sold = steps[4].value;

  return {
    steps: withRates,
    sellThrough: computeSellThrough(sold, listed),
    sellerSubmissions: Number(row.seller_submissions),
  };
}

module.exports = { kpis, salesOverTime, topBrands, inventoryBreakdown, priceBands, funnel };
