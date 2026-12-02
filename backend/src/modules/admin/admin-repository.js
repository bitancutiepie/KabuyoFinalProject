/**
 * Admin (back-office) queries: inventory management and the work queues.
 */
const path = require('path');
const { execFile } = require('child_process');
const { promisify } = require('util');
const db = require('../../shared/infrastructure/persistence/mysql/pool.js');

const execFileAsync = promisify(execFile);
const L = require('../../shared/presentation/labels.js');
const { toCar, invalidateFacetsCache } = require('../cars/car-repository.js');

/* ── inventory ─────────────────────────────────────────────────────────── */

const CAR_COLUMNS = `
  id, stock_no, brand, model, variant, model_year, price, mileage_km,
  transmission, fuel, body_type, condition_type, color, city_hub,
  assurance, status, badge_text, description, created_at, updated_at
`;

const toAdminCar = toCar;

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
  invalidateFacetsCache();
  return carById(result.insertId);
}

async function updateCar(id, payload) {
  const { columns, values } = toColumns(payload);
  if (!columns.length) return carById(id);
  await db.execute(`UPDATE cars SET ${columns.join(', ')} WHERE id = ?`, [...values, id]);
  invalidateFacetsCache();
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
  invalidateFacetsCache();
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
    `SELECT t.*, DATE_FORMAT(t.preferred_date, '%Y-%m-%d') AS preferred_date_str, c.brand, c.model, c.model_year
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
    preferredDate:
      row.preferred_date_str ||
      (row.preferred_date
        ? row.preferred_date instanceof Date
          ? row.preferred_date.toISOString().slice(0, 10)
          : String(row.preferred_date).slice(0, 10)
        : null),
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
    const result = await db.execute(
      'UPDATE sell_submissions SET status = ?, admin_notes = ? WHERE id = ?',
      [status, adminNotes || null, id]
    );
    return result.affectedRows > 0;
  }

  const result = await db.execute(`UPDATE ${table} SET status = ? WHERE id = ?`, [status, id]);
  return result.affectedRows > 0;
}

async function deleteConsignment(id) {
  const result = await db.execute('DELETE FROM sell_submissions WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

async function simulateReservationExpiry(id, seconds = 10) {
  const sec = Math.max(1, Math.min(300, Math.floor(Number(seconds) || 10)));
  const result = await db.execute(
    "UPDATE reservations SET expires_at = DATE_ADD(NOW(), INTERVAL ? SECOND) WHERE id = ? AND status = 'active'",
    [sec, id]
  );
  if (!result.affectedRows) return null;
  const rows = await db.query('SELECT id, expires_at FROM reservations WHERE id = ?', [id]);
  const row = rows[0];
  return row ? { id: row.id, expiresAt: new Date(row.expires_at).toISOString() } : null;
}

async function resetDemoData() {
  const seedScript = path.resolve(__dirname, '../../../../scripts/db-seed.js');
  await execFileAsync(process.execPath, [seedScript, '--force'], {
    cwd: path.resolve(__dirname, '../../../..'),
    timeout: 60000,
  });
  invalidateFacetsCache();
  return true;
}

module.exports = {
  listCars,
  carById,
  createCar,
  updateCar,
  hideCar,
  listReservations,
  simulateReservationExpiry,
  resetDemoData,
  listConsignments,
  listInquiries,
  listTestDrives,
  listReviews,
  STATUS_SETS,
  setStatus,
  deleteConsignment,
};
