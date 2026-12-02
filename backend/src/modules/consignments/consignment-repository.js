/**
 * Consignment submissions.
 *
 * The commission is calculated here, never on the page. The seller types a
 * price and the API decides what KaBuyo keeps — a browser that edits the
 * commission field on the way out changes nothing.
 */
const db = require('../../shared/infrastructure/persistence/mysql/pool.js');
const { config } = require('../../shared/infrastructure/config/env.js');
const { commissionFor } = require('../../shared/domain/money.js');
const L = require('../../shared/presentation/labels.js');

const SELECT = `
  SELECT s.*,
         (SELECT COUNT(*) FROM sell_photos p WHERE p.submission_id = s.id AND (p.shot_type IS NULL OR p.shot_type <> 'document')) AS photo_count
  FROM sell_submissions s
`;

const { makeRef } = require('../../shared/infrastructure/ids/ref.js');

function toSubmission(row) {
  if (!row) return null;

  const asking = Number(row.asking_price);
  const commission = Number(row.commission_amount);
  const net = Number(row.net_payout);

  return {
    id: Number(row.id),
    ref: row.ref_no,
    status: row.status,
    vehicle: {
      brand: row.brand,
      brandOther: row.brand_other,
      model: row.model,
      modelOther: row.model_other,
      year: Number(row.model_year),
      mileageKm:
        row.mileage_km === null || row.mileage_km === undefined ? null : Number(row.mileage_km),
      transmission: row.transmission,
      fuel: row.fuel,
      bodyType: row.body_type || null,
      seatingCapacity: row.seating_capacity || null,
      condition: row.condition_text,
      owners: row.owners,
    },
    pricing: {
      askingPrice: asking,
      askingPriceLabel: L.peso(asking),
      commissionRate: Number(row.commission_rate),
      commissionRateLabel: `${(Number(row.commission_rate) * 100).toFixed(1)}%`,
      commissionAmount: commission,
      commissionAmountLabel: L.peso(commission),
      netPayout: net,
      netPayoutLabel: L.peso(net),
    },
    seller: {
      name: row.seller_name,
      contact: row.seller_contact,
      email: row.seller_email,
    },
    photos:
      row.photo_count === null || row.photo_count === undefined ? [] : Number(row.photo_count),
    adminNotes: row.admin_notes || null,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : null,
  };
}

/**
 * Write the submission and its photos in one transaction.
 *
 * `files` is the multer result for the `photos` field, already on disk. If the
 * insert fails the caller unlinks them; a photo row must never point at a file
 * that was never committed.
 */
async function create({ values, files, userId }) {
  const asking = Number(values.price);
  const rate = config.business.commissionRate;
  const { amount: commission, netPayout: net } = commissionFor(asking, rate);

  return db.transaction(async (conn) => {
    let submissionId = null;
    let ref = makeRef('KB-SELL');

    for (let attempt = 0; attempt < 5 && submissionId === null; attempt += 1) {
      try {
        const [result] = await conn.query(
          `INSERT INTO sell_submissions
             (ref_no, user_id, brand, brand_other, model, model_other, model_year,
              mileage_km, transmission, transmission_other, fuel, fuel_other,
              body_type, seating_capacity,
              condition_text, accident_history, owners, service_records, known_issues,
              asking_price, commission_rate, commission_amount, net_payout,
              seller_name, seller_contact, seller_email, consent, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
          [
            ref,
            userId || null,
            values.brand,
            values.brandOther || null,
            values.model,
            values.modelOther || null,
            values.year,
            values.mileage || null,
            values.transmission || null,
            values.transmissionOther || null,
            values.fuel || null,
            values.fuelOther || null,
            values.bodyType || null,
            values.seatingCapacity || null,
            values.condition || null,
            values.accident || null,
            values.owners || null,
            values.records || null,
            values.issues || null,
            asking,
            rate,
            commission,
            net,
            values.sellerName,
            values.sellerContact,
            String(values.sellerEmail).toLowerCase(),
            values.consent ? 1 : 0,
          ]
        );
        submissionId = result.insertId;
      } catch (err) {
        const isRefCollision =
          err.code === 'ER_DUP_ENTRY' && /uq_sell_ref_no/.test(err.message || '');
        if (!isRefCollision) throw err;
        ref = makeRef('KB-SELL');
      }
    }

    if (submissionId === null) {
      throw new Error('Could not generate a submission reference. Please try again.');
    }

    if (files && files.length) {
      const photoRows = files.map((file) => [
        submissionId,
        `/uploads/${file.filename}`,
        file.shotType || null,
        file.mimetype,
        file.size,
      ]);
      await conn.query(
        `INSERT INTO sell_photos (submission_id, file_path, shot_type, mime_type, size_bytes)
         VALUES ?`,
        [photoRows]
      );
    }

    return submissionId;
  });
}

async function byId(id) {
  return toSubmission(await db.one(`${SELECT} WHERE s.id = ?`, [id]));
}

async function byRef(ref) {
  return toSubmission(await db.one(`${SELECT} WHERE s.ref_no = ?`, [String(ref)]));
}

async function listForUser(userId) {
  const rows = await db.query(
    `${SELECT} WHERE s.user_id = ? ORDER BY s.created_at DESC, s.id DESC`,
    [userId]
  );
  return rows.map(toSubmission);
}

/** Who submitted this, without exposing the rest of the row. */
async function ownerOf(id) {
  const row = await db.one('SELECT id, user_id FROM sell_submissions WHERE id = ?', [id]);
  return row ? { id: Number(row.id), userId: row.user_id ? Number(row.user_id) : null } : null;
}

async function photosFor(submissionId) {
  const rows = await db.query(
    'SELECT file_path, shot_type FROM sell_photos WHERE submission_id = ? ORDER BY id ASC',
    [submissionId]
  );
  return rows.map((row) => ({ url: row.file_path, shotType: row.shot_type }));
}

module.exports = {
  create,
  byId,
  byRef,
  listForUser,
  ownerOf,
  photosFor,
  toSubmission,
  SELECT,
};
