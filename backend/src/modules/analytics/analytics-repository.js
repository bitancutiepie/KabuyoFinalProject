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
  const [[carStats], [resStats], [queueStats]] = await Promise.all([
    db.query(`
      SELECT
        COALESCE(SUM(status <> 'hidden'), 0)                                  AS listed,
        COALESCE(SUM(status = 'available'), 0)                                AS available,
        COALESCE(SUM(status = 'reserved'), 0)                                 AS reserved,
        COALESCE(SUM(status = 'sold'), 0)                                     AS sold,
        COALESCE(SUM(CASE WHEN status = 'available' THEN price ELSE 0 END), 0) AS available_value
      FROM cars
    `),
    db.query(`
      SELECT
        COALESCE(SUM(r.status = 'active'), 0)                                   AS active_holds,
        COALESCE(SUM(r.status = 'completed'), 0)                                AS completed_sales,
        COALESCE(SUM(CASE WHEN r.status = 'completed' THEN c.price ELSE 0 END), 0) AS revenue,
        COALESCE(SUM(CASE WHEN r.status = 'active' THEN r.deposit_amount ELSE 0 END), 0) AS deposits_held
      FROM reservations r
      JOIN cars c ON c.id = r.car_id
    `),
    db.query(`
      SELECT
        (SELECT COUNT(*) FROM inquiries WHERE status = 'new')            AS new_inquiries,
        (SELECT COUNT(*) FROM test_drives WHERE status = 'requested')    AS new_test_drives,
        (SELECT COUNT(*) FROM sell_submissions WHERE status = 'pending') AS pending_consignments,
        (SELECT COUNT(*) FROM reviews WHERE status = 'pending')          AS pending_reviews
    `),
  ]);

  const completedSales = Number(resStats.completed_sales || 0);
  const revenue = Number(resStats.revenue || 0);
  const atv = computeAtv(revenue, completedSales);
  const listed = Number(carStats.listed || 0);
  const sold = Number(carStats.sold || 0);
  const sellThrough = computeSellThrough(sold, listed);

  return {
    listed,
    available: Number(carStats.available || 0),
    reserved: Number(carStats.reserved || 0),
    sold,
    availableValue: Number(carStats.available_value || 0),
    availableValueLabel: L.peso(carStats.available_value || 0),
    activeHolds: Number(resStats.active_holds || 0),
    depositsHeld: Number(resStats.deposits_held || 0),
    depositsHeldLabel: L.peso(resStats.deposits_held || 0),
    completedSales,
    revenue,
    revenueLabel: L.peso(revenue),
    atv,
    atvLabel: L.peso(atv),
    sellThrough,
    sellThroughLabel: sellThrough.toFixed(1) + '%',
    newInquiries: Number(queueStats.new_inquiries || 0),
    newTestDrives: Number(queueStats.new_test_drives || 0),
    pendingConsignments: Number(queueStats.pending_consignments || 0),
    pendingReviews: Number(queueStats.pending_reviews || 0),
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
