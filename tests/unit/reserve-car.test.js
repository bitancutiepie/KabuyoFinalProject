/**
 * The reservation use case against the in-memory adapter.
 *
 * No database, no HTTP: this is the proof that the seam is real. The same
 * assertions run against the MySQL adapter through the smoke suite, and would
 * run unchanged against a Postgres adapter.
 */
const test = require('node:test');
const assert = require('node:assert/strict');

const {
  createMemoryReservationRepository,
} = require('../../backend/src/modules/reservations/adapters/outbound/persistence/memory/reservation-repository.js');
const {
  createReserveCar,
} = require('../../backend/src/modules/reservations/application/use-cases/reserve-car.js');
const { createHoldPolicy } = require('../../backend/src/modules/reservations/domain/policy.js');

const POLICY = createHoldPolicy({ reservationHours: 48, depositRate: 0.02, commissionRate: 0.065 });
const START = new Date('2026-11-16T10:00:00.000Z');

const BUYER = {
  name: 'Ana Cruz',
  email: 'ANA@Example.com',
  phone: '09171234567',
  contactMethod: 'phone',
  notes: null,
};

function setup() {
  const repository = createMemoryReservationRepository({
    cars: [
      { id: 1, price: 1_000_000, status: 'available' },
      { id: 2, price: 850_000, status: 'sold' },
      { id: 3, price: 1_234_567, status: 'available' },
    ],
  });
  let now = START;
  const reserveCar = createReserveCar({ repository, clock: () => now });
  return {
    repository,
    reserveCar,
    advanceHours(hours) {
      now = new Date(now.getTime() + hours * 60 * 60 * 1000);
    },
  };
}

test('first buyer gets the hold, with the 2% deposit computed by the server', async () => {
  const { reserveCar } = setup();

  const outcome = await reserveCar({ carId: 1, userId: 5, buyer: BUYER, policy: POLICY });

  assert.equal(outcome.ok, true);
  assert.equal(outcome.reservation.deposit, 20_000);
  assert.equal(outcome.reservation.status, 'active');
  assert.equal(outcome.reservation.expiresAt.toISOString(), '2026-11-18T10:00:00.000Z');
  assert.equal(outcome.reservation.buyer.email, 'ana@example.com');
});

test('deposit rounds to cents on an awkward price', async () => {
  const { reserveCar } = setup();
  const outcome = await reserveCar({ carId: 3, userId: 5, buyer: BUYER, policy: POLICY });
  assert.equal(outcome.reservation.deposit, 24_691.34);
});

test('a second buyer cannot take the same car', async () => {
  const { reserveCar } = setup();
  await reserveCar({ carId: 1, userId: 5, buyer: BUYER, policy: POLICY });

  const second = await reserveCar({ carId: 1, userId: 6, buyer: BUYER, policy: POLICY });

  assert.equal(second.ok, false);
  assert.equal(second.code, 'CAR_ALREADY_HELD');
});

test('concurrent claims of the last unit produce exactly one winner', async () => {
  const { reserveCar } = setup();

  const results = await Promise.all(
    [1, 2, 3].map((userId) => reserveCar({ carId: 1, userId, buyer: BUYER, policy: POLICY }))
  );

  assert.equal(results.filter((r) => r.ok).length, 1);
  assert.equal(results.filter((r) => r.code === 'CAR_ALREADY_HELD').length, 2);
});

test('once the hold window closes the next buyer can claim the car', async () => {
  const { reserveCar, advanceHours } = setup();
  await reserveCar({ carId: 1, userId: 5, buyer: BUYER, policy: POLICY });

  advanceHours(49);

  const next = await reserveCar({ carId: 1, userId: 6, buyer: BUYER, policy: POLICY });
  assert.equal(next.ok, true);
  assert.equal(next.reservation.userId, 6);
});

test('sold cars and unknown cars are refused with distinct codes', async () => {
  const { reserveCar } = setup();

  assert.equal(
    (await reserveCar({ carId: 2, userId: 5, buyer: BUYER, policy: POLICY })).code,
    'CAR_UNAVAILABLE'
  );
  assert.equal(
    (await reserveCar({ carId: 99, userId: 5, buyer: BUYER, policy: POLICY })).code,
    'CAR_NOT_FOUND'
  );
});

test('the use case rejects malformed input instead of writing a hold', async () => {
  const { reserveCar } = setup();

  await assert.rejects(
    () =>
      reserveCar({
        carId: 1,
        userId: 5,
        buyer: { ...BUYER, contactMethod: 'carrier-pigeon' },
        policy: POLICY,
      }),
    /Unknown contact method/
  );
  await assert.rejects(
    () => reserveCar({ carId: 1, userId: 5, buyer: { ...BUYER, email: '' }, policy: POLICY }),
    /buyer name, email and phone/
  );
});
