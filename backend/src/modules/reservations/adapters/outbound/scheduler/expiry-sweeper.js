/**
 * Reservation expiry sweeper.
 *
 * The 48-hour window is a fact the server owns. The browser may display a
 * countdown, but only this job decides when a hold is over and the car goes
 * back on the showroom floor.
 */
const db = require('../../../../../shared/infrastructure/persistence/mysql/pool.js');
const { config } = require('../../../../../shared/infrastructure/config/env.js');
const { invalidateFacetsCache } = require('../../../../cars/car-repository.js');
const liveEvents = require('../../../../../shared/infrastructure/events/live-events.js');

let timer = null;

async function sweepExpired() {
  const result = await db.transaction(async (conn) => {
    const [expiring] = await conn.query(
      "SELECT id, car_id FROM reservations WHERE status = 'active' AND expires_at <= NOW() FOR UPDATE"
    );
    if (!expiring.length) return { count: 0, carIds: [] };

    const ids = expiring.map((row) => row.id);
    const carIds = [...new Set(expiring.map((row) => row.car_id))];

    await conn.query(
      "UPDATE reservations SET status = 'expired', active_key = NULL WHERE id IN (?) AND status = 'active'",
      [ids]
    );
    await conn.query(
      `UPDATE cars c
       SET c.status = 'available'
       WHERE c.id IN (?)
         AND c.status = 'reserved'
         AND NOT EXISTS (
           SELECT 1 FROM reservations r
           WHERE r.car_id = c.id AND r.status = 'active'
         )`,
      [carIds]
    );
    // The deposit is released with the hold — an expired reservation must not
    // keep counting as money held in safe hold.
    await conn.query(
      `UPDATE transactions SET status = 'void'
       WHERE reservation_id IN (?) AND kind = 'deposit' AND status = 'simulated_paid'`,
      [ids]
    );
    return { count: expiring.length, carIds };
  });
  if (result.count > 0) {
    invalidateFacetsCache();
    for (const carId of result.carIds) {
      liveEvents.broadcast('car:updated', {
        type: 'expired',
        carId: Number(carId),
        status: 'available',
        expiresAt: null,
      });
    }
  }
  return result.count;
}

function startExpirySweeper() {
  const everyMs = Math.max(5, config.business.expirySweepSeconds) * 1000;
  timer = setInterval(() => {
    sweepExpired()
      .then((n) => {
        if (n > 0) console.log(`[expiry] released ${n} reservation(s)`);
      })
      .catch((err) => console.error('[expiry] sweep failed:', err.message));
  }, everyMs);
  if (timer.unref) timer.unref();
  sweepExpired().catch(() => {});
  return timer;
}

function stopExpirySweeper() {
  if (timer) clearInterval(timer);
  timer = null;
}

module.exports = { sweepExpired, startExpirySweeper, stopExpirySweeper };
