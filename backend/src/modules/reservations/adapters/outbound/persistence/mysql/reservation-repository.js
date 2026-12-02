/**
 * Reservation queries.
 *
 * The hard part is not the INSERT, it is the claim. Two buyers pressing
 * "Confirm" on the last unit at the same second must not both get a hold, and
 * a hold that has quietly run out must not block the car either. Both are
 * handled inside one transaction:
 *
 *   1. `SELECT … FOR UPDATE` on the car row serialises everyone trying to
 *      reserve that specific vehicle.
 *   2. Stale holds are expired on the spot, so the 60-second sweeper is a
 *      clean-up job rather than something correctness depends on.
 *   3. The surviving check plus `uq_reservations_active_car` mean a duplicate
 *      is impossible even if the application logic were wrong.
 *
 * `active_key` is 1 while a hold is live and NULL once it closes. MySQL and
 * TiDB both ignore NULLs in a unique index, which is what lets the table hold
 * any number of closed reservations for the same car but only ever one open
 * one.
 */
const db = require('../../../../../../shared/infrastructure/persistence/mysql/pool.js');
const { config } = require('../../../../../../shared/infrastructure/config/env.js');
const { AppError } = require('../../../../../../shared/infrastructure/http/errors.js');
const L = require('../../../../../../shared/presentation/labels.js');
const { depositFor } = require('../../../../../../shared/domain/money.js');
const { canClaim } = require('../../../../domain/claim.js');
const { invalidateFacetsCache } = require('../../../../../cars/car-repository.js');

const SELECT = `
  SELECT r.*,
         c.brand, c.model, c.variant, c.model_year, c.price, c.city_hub,
         c.status AS car_status,
         ci.url   AS primary_image
  FROM reservations r
  JOIN cars c ON c.id = r.car_id
  LEFT JOIN car_images ci ON ci.car_id = c.id AND ci.is_primary = 1
`;

const PUBLIC_COLUMNS = `
  id, ref_no, status, car_id, user_id,
  buyer_name, buyer_email, buyer_phone, contact_method, notes,
  deposit_amount, created_at, expires_at, updated_at
`;

const { makeRef } = require('../../../../../../shared/infrastructure/ids/ref.js');

function toReservation(row) {
  if (!row) return null;

  const price = Number(row.price);
  const deposit = Number(row.deposit_amount);
  const expiresAt = row.expires_at ? new Date(row.expires_at) : null;

  return {
    id: Number(row.id),
    ref: row.ref_no,
    status: row.status,
    carId: Number(row.car_id),
    car: {
      id: Number(row.car_id),
      brand: row.brand,
      title: [row.model_year, row.model, row.variant].filter(Boolean).join(' '),
      year: Number(row.model_year),
      price,
      priceLabel: L.peso(price),
      image: row.primary_image || null,
      primaryImage: row.primary_image || null,
      cityHub: row.city_hub,
      status: row.car_status,
    },
    buyer: {
      name: row.buyer_name,
      email: row.buyer_email,
      phone: row.buyer_phone,
      contactMethod: row.contact_method,
      notes: row.notes || null,
    },
    deposit,
    depositLabel: L.peso(deposit),
    balance: Math.max(0, price - deposit),
    balanceLabel: L.peso(Math.max(0, price - deposit)),
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : null,
    expiresAt: expiresAt ? expiresAt.toISOString() : null,
    closedAt:
      row.status === 'active' || !row.updated_at ? null : new Date(row.updated_at).toISOString(),
    hoursLeft: row.status === 'active' && expiresAt ? L.hoursLeft(expiresAt) : 0,
  };
}

/**
 * Place a hold. Returns the reservation plus the deposit receipt line, because
 * the confirmation page shows both and a second round trip would make the two
 * halves of that screen able to disagree.
 */
async function create({ carId, userId, buyerName, buyerEmail, buyerPhone, contactMethod, notes }) {
  const id = await db.transaction(async (conn) => {
    const [carRows] = await conn.query(
      'SELECT id, price, status FROM cars WHERE id = ? FOR UPDATE',
      [carId]
    );
    const car = carRows[0];
    if (!car) throw AppError.notFound('That vehicle does not exist.');

    // Domain rule: a sold or hidden car is never claimable. The reason is
    // decided in server/domain/reservation/claim.js so the HTTP route, the
    // in-memory adapter and a future Postgres adapter cannot drift apart.
    const verdict = canClaim({ carStatus: car.status });
    if (!verdict.ok) {
      throw new AppError(
        'CAR_UNAVAILABLE',
        'This vehicle is no longer available for reservation.',
        409
      );
    }

    // A hold that ran out but that the sweeper has not reached yet is simply
    // over. Releasing it here keeps the car from being frozen for up to a
    // minute after its window closed.
    const [stale] = await conn.query(
      `SELECT id FROM reservations
       WHERE car_id = ? AND status = 'active' AND expires_at <= NOW()
       FOR UPDATE`,
      [carId]
    );
    if (stale.length) {
      const staleIds = stale.map((row) => row.id);
      await conn.query(
        `UPDATE reservations SET status = 'expired', active_key = NULL
         WHERE id IN (?) AND status = 'active'`,
        [staleIds]
      );
      await conn.query(
        `UPDATE transactions SET status = 'void'
         WHERE reservation_id IN (?) AND kind = 'deposit' AND status = 'simulated_paid'`,
        [staleIds]
      );
    }

    const [holds] = await conn.query(
      `SELECT ref_no, expires_at FROM reservations
       WHERE car_id = ? AND status = 'active' AND active_key = 1 LIMIT 1`,
      [carId]
    );
    if (holds.length) {
      const until = new Date(holds[0].expires_at).toISOString().slice(0, 16).replace('T', ' ');
      throw new AppError(
        'CAR_ALREADY_HELD',
        `Another buyer already holds this vehicle until ${until} UTC. Reserve it once that hold closes.`,
        409
      );
    }

    const price = Number(car.price);
    const deposit = depositFor(price, config.business.depositRate);

    let reservationId = null;
    let ref = makeRef('KB-RES');

    // The ref is random, so a collision is vanishingly unlikely — but "unlikely"
    // is not "impossible", and a retry here costs nothing.
    for (let attempt = 0; attempt < 5 && reservationId === null; attempt += 1) {
      try {
        const [result] = await conn.query(
          `INSERT INTO reservations
             (ref_no, car_id, user_id, buyer_name, buyer_email, buyer_phone,
              contact_method, notes, deposit_amount, status, active_key, expires_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', 1,
                   DATE_ADD(NOW(), INTERVAL ? HOUR))`,
          [
            ref,
            carId,
            userId,
            buyerName,
            buyerEmail,
            buyerPhone,
            contactMethod,
            notes || null,
            deposit,
            config.business.reservationHours,
          ]
        );
        reservationId = result.insertId;
      } catch (err) {
        const refCollision =
          err.code === 'ER_DUP_ENTRY' && /uq_reservations_ref_no/.test(err.message || '');
        if (!refCollision) throw err;
        ref = makeRef('KB-RES');
      }
    }

    if (reservationId === null) {
      throw new Error('Could not generate a reservation reference. Please try again.');
    }

    await conn.query("UPDATE cars SET status = 'reserved' WHERE id = ?", [carId]);

    await conn.query(
      `INSERT INTO transactions (ref_no, receipt_no, reservation_id, user_id, amount, kind, status)
       VALUES (?, ?, ?, ?, ?, 'deposit', 'simulated_paid')`,
      [makeRef('KB-DEP'), makeRef('KB-RCPT'), reservationId, userId, deposit]
    );

    return reservationId;
  });

  invalidateFacetsCache();
  return byId(id);
}

/** One reservation, by primary key. */
async function byId(id) {
  return toReservation(await db.one(`${SELECT} WHERE r.id = ?`, [id]));
}

/** One reservation, by the ref printed on the receipt. */
async function byRef(ref) {
  return toReservation(await db.one(`${SELECT} WHERE r.ref_no = ?`, [String(ref)]));
}

/** Everything a buyer has ever reserved, newest first. */
async function listForUser(userId) {
  const rows = await db.query(
    `${SELECT} WHERE r.user_id = ? ORDER BY r.created_at DESC, r.id DESC`,
    [userId]
  );
  return rows.map(toReservation);
}

/** Every reservation, for the admin dashboard. */
async function listAll({ status, limit = 100 } = {}) {
  const where = status ? 'WHERE r.status = ?' : '';
  return db
    .query(
      `${SELECT} ${where} ORDER BY r.created_at DESC, r.id DESC LIMIT ?`,
      status ? [status, limit] : [limit]
    )
    .then((rows) => rows.map(toReservation));
}

async function loadForUpdate(conn, id) {
  const [rows] = await conn.query(
    `SELECT ${PUBLIC_COLUMNS} FROM reservations WHERE id = ? FOR UPDATE`,
    [id]
  );
  return rows[0] || null;
}

function assertMayTouch(row, user) {
  if (!row) throw AppError.notFound('That reservation does not exist.');
  if (user.role !== 'admin' && Number(row.user_id) !== Number(user.id)) {
    // Same 404 as "does not exist" on purpose: a 403 would confirm that the
    // reference belongs to somebody else.
    throw AppError.notFound('That reservation does not exist.');
  }
}

/**
 * Close a hold and put the car back on the floor. The deposit is voided rather
 * than deleted — a cancelled reservation should still leave a trail.
 */
async function cancel(id, user) {
  await db.transaction(async (conn) => {
    const row = await loadForUpdate(conn, id);
    assertMayTouch(row, user);

    if (row.status !== 'active') {
      throw new AppError('RESERVATION_CLOSED', `This reservation is already ${row.status}.`, 409);
    }

    await conn.query(
      "UPDATE reservations SET status = 'cancelled', active_key = NULL WHERE id = ?",
      [id]
    );
    await conn.query(
      `UPDATE transactions SET status = 'void'
       WHERE reservation_id = ? AND kind = 'deposit' AND status = 'simulated_paid'`,
      [id]
    );
    await conn.query("UPDATE cars SET status = 'available' WHERE id = ? AND status = 'reserved'", [
      row.car_id,
    ]);
  });

  invalidateFacetsCache();
  return byId(id);
}

/** Finalise the purchase: the hold becomes a sale and the car leaves the floor. */
async function complete(id, user) {
  await db.transaction(async (conn) => {
    const row = await loadForUpdate(conn, id);
    assertMayTouch(row, user);

    if (row.status !== 'active') {
      throw new AppError('RESERVATION_CLOSED', `This reservation is already ${row.status}.`, 409);
    }
    if (new Date(row.expires_at).getTime() <= Date.now()) {
      throw new AppError(
        'RESERVATION_EXPIRED',
        'That 48-hour hold has already run out. Place a new reservation to buy this vehicle.',
        409
      );
    }

    await conn.query(
      "UPDATE reservations SET status = 'completed', active_key = NULL WHERE id = ?",
      [id]
    );
    await conn.query("UPDATE cars SET status = 'sold' WHERE id = ?", [row.car_id]);
  });

  invalidateFacetsCache();
  return byId(id);
}

/** Receipt payload: the hold plus the deposit line it produced. */
async function receipt(ref, user) {
  const row = await db.one('SELECT user_id FROM reservations WHERE ref_no = ?', [String(ref)]);
  if (!row) return null;
  // A receipt reference is guessable, so it is checked against the session
  // rather than handed out to anyone who knows the string.
  if (user.role !== 'admin' && Number(row.user_id) !== Number(user.id)) return null;

  const reservation = await byRef(ref);
  if (!reservation) return null;

  const payment = await db.one(
    `SELECT ref_no, receipt_no, amount, kind, status, paid_at
     FROM transactions WHERE reservation_id = ? AND kind = 'deposit' LIMIT 1`,
    [reservation.id]
  );

  return {
    ...reservation,
    payment: payment
      ? {
          ref: payment.ref_no,
          receiptNo: payment.receipt_no,
          amount: Number(payment.amount),
          amountLabel: L.peso(payment.amount),
          status: payment.status,
          paidAt: new Date(payment.paid_at).toISOString(),
        }
      : null,
  };
}

/** Counts by status, for the badges on My Reservations. */
async function summary(userId) {
  const rows = await db.query(
    `SELECT status, COUNT(*) AS n FROM reservations WHERE user_id = ? GROUP BY status`,
    [userId]
  );
  const counts = { active: 0, completed: 0, cancelled: 0, expired: 0 };
  rows.forEach((row) => {
    counts[row.status] = Number(row.n);
  });
  return counts;
}

function createMysqlReservationRepository(model) {
  const target = model || { create, byId, listForUser };
  if (!target || typeof target.create !== 'function') {
    throw new Error(
      'createMysqlReservationRepository requires a model with create/byId/listForUser'
    );
  }

  async function placeHold({ carId, userId, buyer }) {
    let reservation;
    try {
      reservation = await target.create({
        carId,
        userId,
        buyerName: buyer.name,
        buyerEmail: buyer.email,
        buyerPhone: buyer.phone,
        contactMethod: buyer.contactMethod || 'phone',
        notes: buyer.notes || null,
      });
    } catch (err) {
      if (err.code === 'ER_DUP_ENTRY' && /uq_reservations_active_car/.test(err.message || '')) {
        return { ok: false, code: 'CAR_ALREADY_HELD' };
      }
      if (err instanceof AppError) {
        return { ok: false, code: err.code };
      }
      throw err;
    }
    if (!reservation) return { ok: false, code: 'CAR_NOT_FOUND' };
    return { ok: true, reservation };
  }

  async function findById(id) {
    return target.byId(id);
  }

  async function listForUser(userId) {
    return target.listForUser(userId);
  }

  return { placeHold, findById, listForUser };
}

module.exports = {
  toReservation,
  create,
  byId,
  byRef,
  listForUser,
  listAll,
  cancel,
  complete,
  receipt,
  summary,
  createMysqlReservationRepository,
};
