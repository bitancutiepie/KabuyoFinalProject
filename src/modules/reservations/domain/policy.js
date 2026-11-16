/**
 * Hold policy — pure.
 *
 * The 48-hour window, 2% deposit and 6.5% commission are business rules, not
 * configuration of the database. They arrive here as plain numbers (normally
 * wired from server/config/env.js by the composition root) so this module has
 * no dependency on process.env and can be tested in isolation.
 */

/**
 * @param {{ reservationHours?: number, depositRate?: number, commissionRate?: number }} input
 */
function createHoldPolicy(input = {}) {
  const reservationHours = input.reservationHours ?? 48;
  const depositRate = input.depositRate ?? 0.02;
  const commissionRate = input.commissionRate ?? 0.065;

  if (!Number.isFinite(reservationHours) || reservationHours <= 0) {
    throw new Error('reservationHours must be a positive number');
  }
  for (const [name, value] of [
    ['depositRate', depositRate],
    ['commissionRate', commissionRate],
  ]) {
    if (!Number.isFinite(value) || value < 0 || value > 1) {
      throw new Error(`${name} must be a fraction between 0 and 1`);
    }
  }

  return Object.freeze({
    reservationHours,
    depositRate,
    commissionRate,

    /** When a hold opened at `from` stops being valid. */
    holdExpiresAt(from = new Date(), hours = reservationHours) {
      return new Date(new Date(from).getTime() + hours * 60 * 60 * 1000);
    },
  });
}

module.exports = { createHoldPolicy };
