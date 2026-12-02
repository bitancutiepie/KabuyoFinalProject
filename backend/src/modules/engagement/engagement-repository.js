/**
 * Inquiries, test drives and reviews.
 *
 * Three small public write paths that share one shape: validate, verify the
 * car exists, insert, hand back a reference. Reviews are the only one that
 * needs moderation, so they land as `pending` and are invisible to the public
 * read endpoint until an admin publishes them.
 */
const db = require('../../shared/infrastructure/persistence/mysql/pool.js');
const { AppError } = require('../../shared/infrastructure/http/errors.js');
const { makeRef } = require('../../shared/infrastructure/ids/ref.js');

const CURRENT_DATE = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(new Date());

async function carExists(carId) {
  if (!carId) return true; // a general inquiry need not name a vehicle
  const row = await db.one("SELECT id FROM cars WHERE id = ? AND status <> 'hidden'", [carId]);
  return Boolean(row);
}

async function insertWithRef(table, prefix, columns, values) {
  let ref = makeRef(prefix);
  const uniqueKey =
    table === 'inquiries'
      ? 'uq_inquiries_ref_no'
      : table === 'test_drives'
        ? 'uq_test_drives_ref_no'
        : null;

  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      const result = await db.execute(
        `INSERT INTO ${table} (${['ref_no', ...columns].join(', ')})
         VALUES (${new Array(columns.length + 1).fill('?').join(', ')})`,
        [ref, ...values]
      );
      return { id: result.insertId, ref };
    } catch (err) {
      if (uniqueKey && err.code === 'ER_DUP_ENTRY' && err.message.includes(uniqueKey)) {
        ref = makeRef(prefix);
        continue;
      }
      throw err;
    }
  }

  throw new Error('Could not generate a reference. Please try again.');
}

// ── inquiries ────────────────────────────────────────────────────────────
async function createInquiry(values, userId) {
  const carId = values.carId ? Number(values.carId) : null;
  if (!(await carExists(carId))) throw AppError.notFound('That vehicle does not exist.');

  const { id, ref } = await insertWithRef(
    'inquiries',
    'KB-INQ',
    ['user_id', 'car_id', 'name', 'email', 'phone', 'subject', 'message', 'type', 'status'],
    [
      userId || null,
      carId,
      values.name,
      values.email,
      values.phone || null,
      values.subject || null,
      values.message,
      values.type || 'general',
      'new',
    ]
  );

  return { id, ref, status: 'new' };
}

// ── test drives ──────────────────────────────────────────────────────────
async function createTestDrive(values, userId) {
  const carId = values.carId ? Number(values.carId) : null;
  if (!(await carExists(carId))) throw AppError.notFound('That vehicle does not exist.');

  const { id, ref } = await insertWithRef(
    'test_drives',
    'KB-TD',
    [
      'car_id',
      'user_id',
      'name',
      'email',
      'phone',
      'preferred_date',
      'preferred_time',
      'location',
      'notes',
      'status',
    ],
    [
      carId,
      userId || null,
      values.name,
      values.email,
      values.phone,
      values.preferredDate || null,
      values.preferredTime || null,
      values.location || null,
      values.notes || null,
      'requested',
    ]
  );

  return { id, ref, carId, status: 'requested' };
}

// ── reviews ──────────────────────────────────────────────────────────────
async function createReview(values, userId) {
  const carId = Number(values.carId);
  if (!(await carExists(carId))) throw AppError.notFound('That vehicle does not exist.');

  // One review per account per car. Owners can edit later; for now a second
  // submission is a clear "you already reviewed this".
  if (userId) {
    const existing = await db.one('SELECT id FROM reviews WHERE car_id = ? AND user_id = ?', [
      carId,
      userId,
    ]);
    if (existing) {
      throw new AppError('ALREADY_REVIEWED', 'You have already reviewed this vehicle.', 409, {
        rating: 'You have already reviewed this vehicle.',
      });
    }
  }

  const result = await db.execute(
    `INSERT INTO reviews (car_id, user_id, author_name, rating, body, status)
     VALUES (?, ?, ?, ?, ?, 'pending')`,
    [carId, userId || null, values.authorName, values.rating, values.body || null]
  );

  return { id: result.insertId, status: 'pending' };
}

async function listPublishedForCar(carId) {
  const rows = await db.query(
    `SELECT id, author_name, rating, body, created_at
       FROM reviews
      WHERE car_id = ? AND status = 'published'
      ORDER BY created_at DESC
      LIMIT 20`,
    [carId]
  );
  return rows.map((row) => ({
    id: Number(row.id),
    authorName: row.author_name,
    rating: Number(row.rating),
    body: row.body,
    createdAt: row.created_at,
  }));
}

const TODAY = CURRENT_DATE;

module.exports = { createInquiry, createTestDrive, createReview, listPublishedForCar, TODAY };
