/**
 * The claim rule: who may hold a car, and when is a hold over.
 */
const test = require('node:test');
const assert = require('node:assert/strict');

const {
  isHoldExpired,
  canClaim,
} = require('../../backend/src/modules/reservations/domain/claim.js');
const { createHoldPolicy } = require('../../backend/src/modules/reservations/domain/policy.js');

const NOW = new Date('2026-11-16T10:00:00.000Z');
const hoursLater = (n) => new Date(NOW.getTime() + n * 60 * 60 * 1000);

test('a hold is over at exactly its expiry instant (expires_at <= NOW())', () => {
  assert.equal(isHoldExpired(NOW, NOW), true);
  assert.equal(isHoldExpired(new Date(NOW.getTime() + 1), NOW), false);
  assert.equal(isHoldExpired(null, NOW), true);
  assert.equal(isHoldExpired('not-a-date', NOW), true);
});

test('a live hold blocks a second buyer and reports when it ends', () => {
  const verdict = canClaim({
    carStatus: 'reserved',
    activeHold: { expiresAt: hoursLater(30) },
    now: NOW,
  });
  assert.equal(verdict.ok, false);
  assert.equal(verdict.code, 'CAR_ALREADY_HELD');
  assert.equal(verdict.until.toISOString(), hoursLater(30).toISOString());
});

test('an expired hold does not block, even before the sweeper runs', () => {
  const verdict = canClaim({
    carStatus: 'reserved',
    activeHold: { expiresAt: hoursLater(-1) },
    now: NOW,
  });
  assert.deepEqual(verdict, { ok: true });
});

test('sold and hidden cars are never claimable', () => {
  assert.equal(canClaim({ carStatus: 'sold', now: NOW }).code, 'CAR_UNAVAILABLE');
  assert.equal(canClaim({ carStatus: 'hidden', now: NOW }).code, 'CAR_UNAVAILABLE');
  assert.equal(canClaim({ carStatus: null, now: NOW }).code, 'CAR_NOT_FOUND');
});

test('an available car with no hold is claimable', () => {
  assert.deepEqual(canClaim({ carStatus: 'available', activeHold: null, now: NOW }), { ok: true });
});

test('policy derives the 48-hour expiry and validates its inputs', () => {
  const policy = createHoldPolicy({
    reservationHours: 48,
    depositRate: 0.02,
    commissionRate: 0.065,
  });
  assert.equal(policy.holdExpiresAt(NOW).toISOString(), hoursLater(48).toISOString());
  assert.equal(policy.holdExpiresAt(NOW, 1).toISOString(), hoursLater(1).toISOString());
  assert.equal(Object.isFrozen(policy), true);

  assert.throws(() => createHoldPolicy({ reservationHours: 0 }), /positive number/);
  assert.throws(() => createHoldPolicy({ depositRate: 1.5 }), /between 0 and 1/);
});
