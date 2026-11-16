/**
 * MySQL ReservationRepository — the adapter that exists today.
 *
 * It owns every MySQL detail: the `?` placeholders, `insertId`,
 * `DATE_ADD(NOW(), INTERVAL ? HOUR)` and the transaction. The only thing that
 * leaks upward is the port's outcome shape, so swapping this file for a
 * Postgres adapter is a local change.
 *
 * The SQL itself stays in server/models/reservation.model.js, which already
 * implements the atomic claim (SELECT ... FOR UPDATE + the
 * uq_reservations_active_car unique index). This adapter translates that
 * model's AppError codes into port outcomes instead of duplicating the query.
 */
const { AppError } = require('../../../../../../shared/infrastructure/http/errors.js');

/** @type {Record<string, string>} model error code -> port outcome code */
const CODE_MAP = Object.freeze({
  CAR_UNAVAILABLE: 'CAR_UNAVAILABLE',
  CAR_ALREADY_HELD: 'CAR_ALREADY_HELD',
  NOT_FOUND: 'CAR_NOT_FOUND',
});

// The real model is required lazily so a test can inject a fake and stay
// database-free.
function createMysqlReservationRepository(model = require('./reservation-repository.js')) {
  // `now` from the port is deliberately unused: the database clock is
  // authoritative here (NOW() + DATE_ADD), so host clock skew can never extend
  // a hold. The in-memory adapter uses the injected clock instead.
  async function placeHold({ carId, userId, buyer }) {
    try {
      const reservation = await model.create({
        carId,
        userId,
        buyerName: buyer.name,
        buyerEmail: buyer.email,
        buyerPhone: buyer.phone,
        contactMethod: buyer.contactMethod,
        notes: buyer.notes,
      });
      return { ok: true, reservation };
    } catch (err) {
      if (err instanceof AppError) {
        const code = CODE_MAP[err.code];
        if (code) return { ok: false, code };
      }
      throw err;
    }
  }

  async function findById(id) {
    return model.byId(id);
  }

  async function listForUser(userId) {
    return model.listForUser(userId);
  }

  return { placeHold, findById, listForUser };
}

module.exports = { createMysqlReservationRepository };
