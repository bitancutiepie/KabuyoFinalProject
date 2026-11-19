/**
 * In-memory ReservationRepository — an adapter used by tests.
 *
 * It exists to prove the seam is real: the same use case and the same domain
 * rules run here with no database at all. Node's single-threaded execution
 * gives us the atomicity the port demands, which is exactly why production
 * needs the database-level guarantee documented in the port.
 */
const { canClaim } = require('../../../../domain/claim.js');
const { depositFor } = require('../../../../../../shared/domain/money.js');

/**
 * @param {{ cars?: Array<{id: number, price: number, status: string}> }} [seed]
 */
function createMemoryReservationRepository(seed = {}) {
  const cars = new Map((seed.cars || []).map((car) => [Number(car.id), { ...car }]));
  /** @type {Map<number, object>} */
  const holds = new Map();
  let nextId = 1;

  function activeHoldFor(carId) {
    for (const hold of holds.values()) {
      if (hold.carId === carId) return hold;
    }
    return null;
  }

  async function peek(carId) {
    const car = cars.get(Number(carId));
    if (!car) return null;
    return { carStatus: car.status, activeHold: activeHoldFor(Number(carId)) };
  }

  async function placeHold({ carId, userId, buyer, policy, now = new Date() }) {
    const car = cars.get(Number(carId));
    if (!car) return { ok: false, code: 'CAR_NOT_FOUND' };

    // Expiring on read is the in-memory analogue of the adapter's
    // "release stale holds inside the transaction" step.
    const existing = activeHoldFor(Number(carId));
    if (existing) {
      const verdict = canClaim({ carStatus: car.status, activeHold: existing, now });
      if (!verdict.ok) return verdict;
      holds.delete(existing.id);
    }

    const verdict = canClaim({ carStatus: car.status, activeHold: null, now });
    if (!verdict.ok) return verdict;

    const id = nextId;
    nextId += 1;
    const hours = policy.reservationHours;
    const reservation = {
      id,
      ref: `KB-RES-${String(id).padStart(4, '0')}`,
      status: 'active',
      carId: Number(carId),
      userId: Number(userId),
      buyer: { ...buyer },
      deposit: depositFor(car.price, policy.depositRate),
      createdAt: new Date(now),
      expiresAt: new Date(new Date(now).getTime() + hours * 60 * 60 * 1000),
    };
    holds.set(id, reservation);
    car.status = 'reserved';
    return { ok: true, reservation };
  }

  async function findById(id) {
    return holds.get(Number(id)) || null;
  }

  async function listForUser(userId) {
    return [...holds.values()].filter((hold) => hold.userId === Number(userId));
  }

  return { placeHold, findById, listForUser, peek, _cars: cars, _holds: holds };
}

module.exports = { createMemoryReservationRepository };
