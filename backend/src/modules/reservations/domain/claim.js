/**
 * Can this vehicle be held right now? — pure.
 *
 * This is the rule the whole reservation feature turns on:
 *
 *   - a car that is sold or hidden is never claimable
 *   - a live hold blocks a second buyer
 *   - a hold whose window has closed does NOT block, even if the sweeper has
 *     not reached it yet
 *
 * The database enforces the same rule twice over (SELECT ... FOR UPDATE plus
 * the `uq_reservations_active_car` unique index on `active_key`), which is why
 * this function returns outcomes instead of throwing: the adapter decides how
 * an outcome becomes an HTTP status.
 */

/** A hold is over at exactly its expiry instant, matching `expires_at <= NOW()`. */
function isHoldExpired(expiresAt, now = new Date()) {
  if (!expiresAt) return true;
  const end = new Date(expiresAt).getTime();
  if (Number.isNaN(end)) return true;
  return end <= new Date(now).getTime();
}

const NOT_CLAIMABLE_STATUSES = new Set(['sold', 'hidden']);

/**
 * @param {{
 *   carStatus?: string|null,
 *   activeHold?: { expiresAt: Date|string }|null,
 *   now?: Date
 * }} input
 * @returns {{ok: true} | {ok: false, code: string, until?: Date}}
 */
function canClaim({ carStatus = null, activeHold = null, now = new Date() } = {}) {
  if (!carStatus) {
    return { ok: false, code: 'CAR_NOT_FOUND' };
  }
  if (NOT_CLAIMABLE_STATUSES.has(carStatus)) {
    return { ok: false, code: 'CAR_UNAVAILABLE' };
  }
  if (activeHold && !isHoldExpired(activeHold.expiresAt, now)) {
    return {
      ok: false,
      code: 'CAR_ALREADY_HELD',
      until: new Date(activeHold.expiresAt),
    };
  }
  return { ok: true };
}

module.exports = { isHoldExpired, canClaim };
