/**
 * Reserve a car — application use case.
 *
 * Depends on ports only: a ReservationRepository and a hold policy. It knows
 * nothing about Express, SQL, cookies or status codes. That is what makes the
 * swap demonstrable — this file is identical whether the repository below it
 * talks to MySQL or Postgres.
 *
 * Wiring note: the live `/api/reservations` route still runs through
 * server/models/reservation.model.js, which now delegates its decisions to the
 * same domain rules. Replacing that call with `reserveCar` is the remaining
 * step and is tracked in docs/ARCHITECTURE.md.
 */
const { canClaim } = require('../../domain/reservation/claim');

const CONTACT_METHODS = Object.freeze(['phone', 'whatsapp', 'email']);

/**
 * @param {{ repository: import('../ports/reservation-repository').ReservationRepository,
 *           clock?: () => Date }} deps
 */
function createReserveCar({ repository, clock = () => new Date() }) {
  if (!repository || typeof repository.placeHold !== 'function') {
    throw new Error('createReserveCar requires a repository implementing placeHold');
  }

  /**
   * @param {{ carId: number, userId: number, buyer: object, policy: object }} input
   * @returns {Promise<import('../ports/reservation-repository').HoldOutcome>}
   */
  return async function reserveCar({ carId, userId, buyer, policy }) {
    if (!Number.isInteger(Number(carId)) || Number(carId) < 1) {
      return { ok: false, code: 'CAR_NOT_FOUND' };
    }
    if (!buyer || !buyer.name || !buyer.email || !buyer.phone) {
      throw new Error('reserveCar requires a buyer name, email and phone');
    }
    if (buyer.contactMethod && !CONTACT_METHODS.includes(buyer.contactMethod)) {
      throw new Error(`Unknown contact method: ${buyer.contactMethod}`);
    }

    const now = clock();

    // Cheap pre-check against whatever the adapter already knows; the adapter
    // still re-checks atomically, because this read can be stale by the time
    // it matters. The deposit itself is computed by the adapter from the price
    // it reads inside the lock, never from anything the client sent.
    if (typeof repository.peek === 'function') {
      const known = await repository.peek(carId);
      if (known) {
        const verdict = canClaim({ ...known, now });
        if (!verdict.ok) return verdict;
      }
    }

    const outcome = await repository.placeHold({
      carId: Number(carId),
      userId: Number(userId),
      buyer: {
        name: buyer.name,
        email: String(buyer.email).toLowerCase(),
        phone: buyer.phone,
        contactMethod: buyer.contactMethod || 'phone',
        notes: buyer.notes || null,
      },
      policy,
      now,
    });

    return outcome;
  };
}

module.exports = { createReserveCar, CONTACT_METHODS };
