/**
 * Admin queries: analytics, inventory management and the work queues.
 *
 * Everything here is behind `requireRole('admin')`. The analytics numbers come
 * from the SQL views (v_funnel, v_inventory_status, v_top_brands, v_price_bands,
 * v_sales_by_month) so the dashboard and the database can never disagree about
 * what a "sale" or a "listing" is.
 */
const db = require('../../../../../../shared/infrastructure/persistence/mysql/pool.js');
const L = require('../../../../../../shared/presentation/labels.js');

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

  return {
    listed: Number(row.listed),
    available: Number(row.available),
    reserved: Number(row.reserved),
    sold: Number(row.sold),
    availableValue: Number(row.available_value),
    availableValueLabel: L.peso(row.available_value),
    activeHolds: Number(row.active_holds),
    depositsHeld: Number(row.deposits_held),
    depositsHeldLabel: L.peso(row.deposits_held),
    completedSales: Number(row.completed_sales),
    revenue: Number(row.revenue),
    revenueLabel: L.peso(row.revenue),
    newInquiries: Number(row.new_inquiries),
    newTestDrives: Number(row.new_test_drives),
    pendingConsignments: Number(row.pending_consignments),
    pendingReviews: Number(row.pending_reviews),
  };
}

async function salesOverTime() {
  const rows = await db.query('SELECT month, deals, revenue FROM v_sales_by_month ORDER BY month ASC');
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

  // Conversion is measured against the step before it, which is the number a
  // manager actually acts on ("how many inquiries became test drives?").
  const withRates = steps.map((step, index) => {
    const previous = index === 0 ? step.value : steps[index - 1].value;
    return {
      ...step,
      rateFromPrevious: previous ? Math.round((step.value / previous) * 1000) / 10 : null,
    };
  });

  const listed = steps[0].value;
  const sold = steps[4].value;

  return {
    steps: withRates,
    sellThrough: listed ? Math.round((sold / listed) * 1000) / 10 : 0,
    sellerSubmissions: Number(row.seller_submissions),
  };
}

/* ── inventory ─────────────────────────────────────────────────────────── */

const CAR_COLUMNS = `
  id, stock_no, brand, model, variant, model_year, price, mileage_km,
  transmission, fuel, body_type, condition_type, color, city_hub,
  assurance, status, badge_text, description, created_at, updated_at
`;

function toAdminCar(row) {
  return {
    id: Number(row.id),
    stockNo: row.stock_no,
    brand: row.brand,
    model: row.model,
    variant: row.variant,
    title: [row.model_year, row.model, row.variant].filter(Boolean).join(' '),
    year: Number(row.model_year),
    price: Number(row.price),
    priceLabel: L.peso(row.price),
    mileageKm: Number(row.mileage_km),
    mileageLabel: L.mileage(row.mileage_km),
    transmission: row.transmission,
    transmissionLabel: L.TRANSMISSION[row.transmission] || row.transmission,
    fuel: row.fuel,
    fuelLabel: L.FUEL[row.fuel] || row.fuel,
    bodyType: row.body_type,
    bodyLabel: L.BODY[row.body_type] || row.body_type,
    conditionType: row.condition_type,
    color: row.color,
    cityHub: row.city_hub,
    assurance: row.assurance,
    status: row.status,
    statusLabel: L.STATUS[row.status] || row.status,
    badgeText: row.badge_text,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : null,
  };
}

async function listCars({ status, brand, q, limit = 100 } = {}) {
  const where = [];
  const params = [];

  if (status) {
    where.push('status = ?');
    params.push(status);
  }
  if (brand) {
    where.push('brand = ?');
    params.push(brand);
  }
  if (q) {
    where.push('(brand LIKE ? OR model LIKE ? OR variant LIKE ? OR stock_no LIKE ?)');
    const pattern = `%${q}%`;
    params.push(pattern, pattern, pattern, pattern);
  }

  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const rows = await db.query(
    `SELECT ${CAR_COLUMNS} FROM cars ${clause} ORDER BY created_at DESC, id DESC LIMIT ?`,
    [...params, limit]
  );
  return rows.map(toAdminCar);
}

async function carById(id) {
  const row = await db.one(`SELECT ${CAR_COLUMNS} FROM cars WHERE id = ?`, [id]);
  return row ? toAdminCar(row) : null;
}

const EDITABLE = {
  stockNo: 'stock_no',
  brand: 'brand',
  model: 'model',
  variant: 'variant',
  year: 'model_year',
  price: 'price',
  mileageKm: 'mileage_km',
  transmission: 'transmission',
  fuel: 'fuel',
  bodyType: 'body_type',
  conditionType: 'condition_type',
  color: 'color',
  cityHub: 'city_hub',
  assurance: 'assurance',
  status: 'status',
  badgeText: 'badge_text',
  description: 'description',
};

function toColumns(payload) {
  const columns = [];
  const values = [];
  Object.entries(EDITABLE).forEach(([key, column]) => {
    if (payload[key] === undefined) return;
    columns.push(`${column} = ?`);
    values.push(payload[key] === '' ? null : payload[key]);
  });
  return { columns, values };
}

async function createCar(payload) {
  const result = await db.execute(
    `INSERT INTO cars
       (stock_no, brand, model, variant, model_year, price, mileage_km,
        transmission, fuel, body_type, condition_type, color, city_hub,
        assurance, status, badge_text, description)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      payload.stockNo,
      payload.brand,
      payload.model,
      payload.variant || null,
      payload.year,
      payload.price,
      payload.mileageKm || 0,
      payload.transmission || 'automatic',
      payload.fuel || 'gasoline',
      payload.bodyType,
      payload.conditionType || 'used',
      payload.color || null,
      payload.cityHub || null,
      payload.assurance || 'none',
      payload.status || 'available',
      payload.badgeText || null,
      payload.description || null,
    ]
  );
  return carById(result.insertId);
}

async function updateCar(id, payload) {
  const { columns, values } = toColumns(payload);
  if (!columns.length) return carById(id);
  await db.execute(`UPDATE cars SET ${columns.join(', ')} WHERE id = ?`, [...values, id]);
  return carById(id);
}

/**
 * Removing a car soft-deletes it by hiding it. A hard DELETE would orphan the
 * reservations and inquiries that reference it — the history of a sale is
 * worth more than a tidy table.
 */
async function hideCar(id) {
  const before = await carById(id);
  if (!before) return null;
  await db.execute("UPDATE cars SET status = 'hidden' WHERE id = ?", [id]);
  return carById(id);
}

/* ── queues ────────────────────────────────────────────────────────────── */

async function listReservations({ status, limit = 100 } = {}) {
  const clause = status ? 'WHERE r.status = ?' : '';
  const rows = await db.query(
    `SELECT r.*, c.brand, c.model, c.variant, c.model_year, c.price
     FROM reservations r
     JOIN cars c ON c.id = r.car_id
     ${clause}
     ORDER BY r.created_at DESC, r.id DESC
     LIMIT ?`,
    status ? [status, limit] : [limit]
  );

  return rows.map((row) => ({
    id: Number(row.id),
    ref: row.ref_no,
    status: row.status,
    carId: Number(row.car_id),
    carTitle: [row.model_year, row.model, row.variant].filter(Boolean).join(' '),
    buyerName: row.buyer_name,
    buyerEmail: row.buyer_email,
    buyerPhone: row.buyer_phone,
    deposit: Number(row.deposit_amount),
    depositLabel: L.peso(row.deposit_amount),
    price: Number(row.price),
    priceLabel: L.peso(row.price),
    createdAt: new Date(row.created_at).toISOString(),
    expiresAt: new Date(row.expires_at).toISOString(),
    hoursLeft: row.status === 'active' ? L.hoursLeft(row.expires_at) : 0,
  }));
}

async function listConsignments({ status, limit = 100 } = {}) {
  const clause = status ? 'WHERE status = ?' : '';
  const rows = await db.query(
    `SELECT * FROM sell_submissions ${clause} ORDER BY created_at DESC, id DESC LIMIT ?`,
    status ? [status, limit] : [limit]
  );

  return rows.map((row) => ({
    id: Number(row.id),
    ref: row.ref_no,
    status: row.status,
    vehicle: [row.model_year, row.brand, row.model].filter(Boolean).join(' '),
    askingPrice: Number(row.asking_price),
    askingPriceLabel: L.peso(row.asking_price),
    commissionAmount: Number(row.commission_amount),
    commissionAmountLabel: L.peso(row.commission_amount),
    netPayoutLabel: L.peso(row.net_payout),
    sellerName: row.seller_name,
    sellerEmail: row.seller_email,
    sellerContact: row.seller_contact,
    adminNotes: row.admin_notes,
    createdAt: new Date(row.created_at).toISOString(),
  }));
}

async function listInquiries({ status, limit = 100 } = {}) {
  const clause = status ? 'WHERE i.status = ?' : '';
  const rows = await db.query(
    `SELECT i.*, c.brand, c.model, c.model_year
     FROM inquiries i
     LEFT JOIN cars c ON c.id = i.car_id
     ${clause}
     ORDER BY i.created_at DESC, i.id DESC
     LIMIT ?`,
    status ? [status, limit] : [limit]
  );

  return rows.map((row) => ({
    id: Number(row.id),
    ref: row.ref_no,
    status: row.status,
    type: row.type,
    name: row.name,
    email: row.email,
    phone: row.phone,
    subject: row.subject,
    message: row.message,
    carTitle: row.model ? [row.model_year, row.brand, row.model].filter(Boolean).join(' ') : null,
    createdAt: new Date(row.created_at).toISOString(),
  }));
}

async function listTestDrives({ status, limit = 100 } = {}) {
  const clause = status ? 'WHERE t.status = ?' : '';
  const rows = await db.query(
    `SELECT t.*, c.brand, c.model, c.model_year
     FROM test_drives t
     LEFT JOIN cars c ON c.id = t.car_id
     ${clause}
     ORDER BY t.created_at DESC, t.id DESC
     LIMIT ?`,
    status ? [status, limit] : [limit]
  );

  return rows.map((row) => ({
    id: Number(row.id),
    ref: row.ref_no,
    status: row.status,
    carId: row.car_id ? Number(row.car_id) : null,
    name: row.name,
    email: row.email,
    phone: row.phone,
    carTitle: row.model ? [row.model_year, row.brand, row.model].filter(Boolean).join(' ') : null,
    preferredDate: row.preferred_date ? String(row.preferred_date).slice(0, 10) : null,
    preferredTime: row.preferred_time,
    location: row.location,
    notes: row.notes,
    createdAt: new Date(row.created_at).toISOString(),
  }));
}

async function listReviews({ status, limit = 100 } = {}) {
  const clause = status ? 'WHERE r.status = ?' : '';
  const rows = await db.query(
    `SELECT r.*, c.brand, c.model, c.model_year
     FROM reviews r
     JOIN cars c ON c.id = r.car_id
     ${clause}
     ORDER BY r.created_at DESC, r.id DESC
     LIMIT ?`,
    status ? [status, limit] : [limit]
  );

  return rows.map((row) => ({
    id: Number(row.id),
    status: row.status,
    rating: Number(row.rating),
    body: row.body,
    authorName: row.author_name,
    carTitle: [row.model_year, row.brand, row.model].filter(Boolean).join(' '),
    createdAt: new Date(row.created_at).toISOString(),
  }));
}

const STATUS_SETS = {
  sell_submissions: ['pending', 'inspection', 'verified', 'rejected', 'listed'],
  inquiries: ['new', 'replied', 'closed'],
  test_drives: ['requested', 'confirmed', 'completed', 'cancelled'],
  reviews: ['pending', 'published', 'hidden'],
};

function isKnownStatus(table, status) {
  return (STATUS_SETS[table] || []).includes(status);
}

async function setStatus(table, id, status, adminNotes) {
  if (!isKnownStatus(table, status)) return false;

  if (table === 'sell_submissions' && adminNotes !== undefined) {
    await db.execute('UPDATE sell_submissions SET status = ?, admin_notes = ? WHERE id = ?', [
      status,
      adminNotes || null,
      id,
    ]);
    return true;
  }

  await db.execute(`UPDATE ${table} SET status = ? WHERE id = ?`, [status, id]);
  return true;
}

module.exports = {
  kpis,
  salesOverTime,
  topBrands,
  inventoryBreakdown,
  priceBands,
  funnel,
  listCars,
  carById,
  createCar,
  updateCar,
  hideCar,
  listReservations,
  listConsignments,
  listInquiries,
  listTestDrives,
  listReviews,
  setStatus,
  isKnownStatus,
  STATUS_SETS,
};
