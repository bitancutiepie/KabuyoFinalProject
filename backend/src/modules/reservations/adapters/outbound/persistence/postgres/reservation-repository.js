/**
 * PostgreSQL ReservationRepository — the second adapter.
 *
 * Same port, same use case, same tests. The only thing that changed is the
 * dialect: `$1` placeholders, `RETURNING id`, `now() + interval`, and the
 * `23505` (unique_violation) error code. `SELECT ... FOR UPDATE` behaves
 * identically, which is what makes the hold atomic on both engines.
 *
 * The SQL below is a faithful port of server/models/reservation.model.js.
 * Keeping it in one place (rather than sharing SQL strings) is deliberate:
 * each adapter owns its own dialect, and the port is the only contract.
 */
const { AppError } = require('../../../../../../shared/domain/errors.js');
const { depositFor } = require('../../../../../../shared/domain/money.js');
const { makeRef } = require('../../../../../../shared/infrastructure/ids/ref.js');
const L = require('../../../../../../shared/presentation/labels.js');

const SELECT = `
  SELECT r.*,
         c.brand, c.model, c.variant, c.model_year, c.price, c.city_hub,
         c.status AS car_status,
         ci.url   AS primary_image
  FROM reservations r
  JOIN cars c ON c.id = r.car_id
  LEFT JOIN car_images ci ON ci.car_id = c.id AND ci.is_primary = true
`;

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

function createPostgresReservationRepository(pool) {
  if (!pool || typeof pool.connect !== 'function') {
    throw new Error('createPostgresReservationRepository requires a pg Pool');
  }

  async function placeHold({ carId, userId, buyer, policy }) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const carRes = await client.query(
        'SELECT id, price, status FROM cars WHERE id = $1 FOR UPDATE',
        [carId]
      );
      const car = carRes.rows[0];
      if (!car) throw AppError.notFound('That vehicle does not exist.');

      if (car.status === 'sold' || car.status === 'hidden') {
        throw new AppError(
          'CAR_UNAVAILABLE',
          'This vehicle is no longer available for reservation.',
          409
        );
      }

      const expiredRes = await client.query(
        `UPDATE reservations SET status = 'expired', active_key = NULL
         WHERE car_id = $1 AND status = 'active' AND expires_at <= now()
         RETURNING id`,
        [carId]
      );
      if (expiredRes && expiredRes.rows && expiredRes.rows.length > 0) {
        await client.query(
          `UPDATE transactions SET status = 'void'
           WHERE reservation_id = ANY($1) AND kind = 'deposit' AND status = 'simulated_paid'`,
          [expiredRes.rows.map((r) => r.id)]
        );
      }

      const holdsRes = await client.query(
        `SELECT ref_no, expires_at FROM reservations
         WHERE car_id = $1 AND status = 'active' AND active_key = 1 LIMIT 1`,
        [carId]
      );
      if (holdsRes.rows.length) {
        const until = new Date(holdsRes.rows[0].expires_at)
          .toISOString()
          .slice(0, 16)
          .replace('T', ' ');
        throw new AppError(
          'CAR_ALREADY_HELD',
          `Another buyer already holds this vehicle until ${until} UTC. Reserve it once that hold closes.`,
          409
        );
      }

      const price = Number(car.price);
      const rate = (policy && policy.depositRate) || 0.02;
      const hours = (policy && policy.reservationHours) || 48;
      const deposit = depositFor(price, rate);

      let reservationId = null;
      let ref = makeRef('KB-RES');

      for (let attempt = 0; attempt < 5 && reservationId === null; attempt += 1) {
        try {
          const ins = await client.query(
            `INSERT INTO reservations
               (ref_no, car_id, user_id, buyer_name, buyer_email, buyer_phone,
                contact_method, notes, deposit_amount, status, active_key, expires_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'active', 1,
                     now() + ($10::int * interval '1 hour'))
             RETURNING id`,
            [
              ref,
              carId,
              userId,
              buyer.name,
              buyer.email,
              buyer.phone,
              buyer.contactMethod,
              buyer.notes || null,
              deposit,
              hours,
            ]
          );
          reservationId = ins.rows[0].id;
        } catch (err) {
          const refCollision =
            err.code === '23505' && /uq_reservations_ref_no/.test(err.message || '');
          if (!refCollision) throw err;
          ref = makeRef('KB-RES');
        }
      }

      if (reservationId === null) {
        throw new Error('Could not generate a reservation reference. Please try again.');
      }

      await client.query("UPDATE cars SET status = 'reserved' WHERE id = $1", [carId]);

      await client.query(
        `INSERT INTO transactions (ref_no, receipt_no, reservation_id, user_id, amount, kind, status)
         VALUES ($1, $2, $3, $4, $5, 'deposit', 'simulated_paid')`,
        [makeRef('KB-DEP'), makeRef('KB-RCPT'), reservationId, userId, deposit]
      );

      await client.query('COMMIT');

      const row = await findById(reservationId);
      return { ok: true, reservation: row };
    } catch (err) {
      try {
        await client.query('ROLLBACK');
      } catch (_) {
        // Ignore rollback failures during error cleanup
      }
      if (err instanceof AppError) {
        const code = err.code === 'NOT_FOUND' ? 'CAR_NOT_FOUND' : err.code;
        if (['CAR_UNAVAILABLE', 'CAR_ALREADY_HELD', 'CAR_NOT_FOUND'].includes(code)) {
          return { ok: false, code };
        }
      }
      throw err;
    } finally {
      client.release();
    }
  }

  async function findById(id) {
    const res = await pool.query(`${SELECT} WHERE r.id = $1`, [id]);
    return toReservation(res.rows[0] || null);
  }

  async function listForUser(userId) {
    const res = await pool.query(
      `${SELECT} WHERE r.user_id = $1 ORDER BY r.created_at DESC, r.id DESC`,
      [userId]
    );
    return res.rows.map(toReservation);
  }

  return { placeHold, findById, listForUser };
}

module.exports = { createPostgresReservationRepository };
