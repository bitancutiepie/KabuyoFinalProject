/**
 * ReservationRepository — the port.
 *
 * The application layer depends on this contract only. MySQL today, Postgres
 * tomorrow: a new adapter implements the same method and the use case, the
 * domain rules and the tests stay untouched.
 *
 * Atomicity is part of the contract, not an implementation detail. `placeHold`
 * MUST be executed such that two concurrent calls for the same car can never
 * both succeed — the MySQL adapter does it inside one transaction with
 * `SELECT ... FOR UPDATE` and the `uq_reservations_active_car` unique index.
 * Any adapter that cannot guarantee that is not a valid implementation.
 *
 * @typedef {Object} HoldRequest
 * @property {number} carId
 * @property {number} userId
 * @property {{name: string, email: string, phone: string, contactMethod: string, notes?: string|null}} buyer
 * @property {{reservationHours: number, depositRate: number}} policy
 * @property {Date} [now]
 *
 * @typedef {Object} Reservation
 * @property {number|string} id
 * @property {string} ref
 * @property {string} status
 *
 * @typedef {{ok: true, reservation: Reservation} |
 *           {ok: false, code: 'CAR_NOT_FOUND'|'CAR_UNAVAILABLE'|'CAR_ALREADY_HELD', until?: Date}} HoldOutcome
 *
 * @typedef {Object} ReservationRepository
 * @property {(request: HoldRequest) => Promise<HoldOutcome>} placeHold
 * @property {(id: number|string) => Promise<Reservation|null>} findById
 * @property {(userId: number) => Promise<Reservation[]>} listForUser
 */

/** Method names every adapter must expose. Used by the contract test. */
const PORT_METHODS = Object.freeze(['placeHold', 'findById', 'listForUser']);

module.exports = { PORT_METHODS };
