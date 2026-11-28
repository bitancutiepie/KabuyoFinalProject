/**
 * Postgres adapter conformance — same contract as the MySQL adapter.
 * The mock pool stands in for `pg` so the test stays database-free.
 */
const test = require('node:test');
const assert = require('node:assert/strict');

// Provide dummy environment variables for unit tests so they can run without a .env file (e.g. CI)
process.env.DB_HOST = process.env.DB_HOST || 'localhost';
process.env.DB_USER = process.env.DB_USER || 'root';
process.env.DB_NAME = process.env.DB_NAME || 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || '012345678901234567890123456789012';

const {
  PORT_METHODS,
} = require('../../backend/src/modules/reservations/application/ports/reservation-repository.js');
const {
  createPostgresReservationRepository,
} = require('../../backend/src/modules/reservations/adapters/outbound/persistence/postgres/reservation-repository.js');

const BUYER = {
  name: 'Ana Cruz',
  email: 'ana@example.com',
  phone: '09171234567',
  contactMethod: 'phone',
};

/**
 * Build a mock pg pool. `responses` is an array of { rows, rowCount } or Error.
 * Both client.query() and pool.query() shift from the same queue, so the test
 * controls the full sequence of SQL calls in order.
 */
function makeMockPool(responses = []) {
  const queue = [...responses];
  const next = () => {
    if (queue.length === 0) return { rows: [], rowCount: 0 };
    const r = queue.shift();
    if (r instanceof Error) throw r;
    return r;
  };
  const client = {
    query: async () => next(),
    release: () => {},
  };
  return {
    connect: async () => client,
    query: async () => next(),
  };
}

test('Postgres adapter implements every method on the port', () => {
  const pool = makeMockPool();
  const adapter = createPostgresReservationRepository(pool);
  for (const method of PORT_METHODS) {
    assert.equal(typeof adapter[method], 'function', `missing ${method}()`);
  }
});

test('Postgres adapter refuses a sold car', async () => {
  const pool = makeMockPool([
    { rows: [], rowCount: 0 }, // BEGIN
    { rows: [{ id: 2, price: 850000, status: 'sold' }], rowCount: 1 }, // SELECT car
    { rows: [], rowCount: 0 }, // ROLLBACK
  ]);
  const adapter = createPostgresReservationRepository(pool);
  const outcome = await adapter.placeHold({ carId: 2, userId: 5, buyer: BUYER });
  assert.equal(outcome.ok, false);
  assert.equal(outcome.code, 'CAR_UNAVAILABLE');
});

test('Postgres adapter refuses an unknown car', async () => {
  const pool = makeMockPool([{ rows: [], rowCount: 0 }]);
  const adapter = createPostgresReservationRepository(pool);
  const outcome = await adapter.placeHold({ carId: 99, userId: 5, buyer: BUYER });
  assert.equal(outcome.ok, false);
  assert.equal(outcome.code, 'CAR_NOT_FOUND');
});

test('Postgres adapter returns the reservation on success', async () => {
  const now = new Date();
  const expires = new Date(now.getTime() + 48 * 3600000);
  const pool = makeMockPool([
    { rows: [], rowCount: 0 }, // BEGIN
    { rows: [{ id: 1, price: 1000000, status: 'available' }], rowCount: 1 }, // SELECT car FOR UPDATE
    { rowCount: 0 }, // UPDATE expired holds
    { rows: [], rowCount: 0 }, // SELECT active holds
    { rows: [{ id: 7 }], rowCount: 1 }, // INSERT ... RETURNING id
    { rowCount: 1 }, // UPDATE car status
    { rowCount: 1 }, // INSERT transaction
    { rows: [], rowCount: 0 }, // COMMIT
    {
      rows: [
        {
          id: 7,
          ref_no: 'KB-RES-0007',
          status: 'active',
          car_id: 1,
          user_id: 5,
          buyer_name: 'Ana Cruz',
          buyer_email: 'ana@example.com',
          buyer_phone: '09171234567',
          contact_method: 'phone',
          notes: null,
          deposit_amount: 20000,
          created_at: now,
          expires_at: expires,
          updated_at: null,
          brand: 'Toyota',
          model: 'Vios',
          variant: 'G',
          model_year: 2024,
          price: 1000000,
          city_hub: 'Manila',
          car_status: 'reserved',
          primary_image: null,
        },
      ],
      rowCount: 1,
    }, // findById
  ]);
  const adapter = createPostgresReservationRepository(pool);
  const outcome = await adapter.placeHold({ carId: 1, userId: 5, buyer: BUYER });
  assert.equal(outcome.ok, true);
  assert.equal(outcome.reservation.id, 7);
  assert.equal(outcome.reservation.deposit, 20000);
});

test('Postgres adapter voids deposit when expiring a stale hold inline', async () => {
  const now = new Date();
  const expires = new Date(now.getTime() + 48 * 3600000);
  const capturedQueries = [];
  const responses = [
    { rows: [], rowCount: 0 }, // BEGIN
    { rows: [{ id: 1, price: 1000000, status: 'available' }], rowCount: 1 }, // SELECT car FOR UPDATE
    { rows: [{ id: 42 }], rowCount: 1 }, // UPDATE expired holds RETURNING id
    { rowCount: 1 }, // UPDATE transactions SET status = 'void'
    { rows: [], rowCount: 0 }, // SELECT active holds
    { rows: [{ id: 8 }], rowCount: 1 }, // INSERT ... RETURNING id
    { rowCount: 1 }, // UPDATE car status
    { rowCount: 1 }, // INSERT transaction
    { rows: [], rowCount: 0 }, // COMMIT
    {
      rows: [
        {
          id: 8,
          ref_no: 'KB-RES-0008',
          status: 'active',
          car_id: 1,
          user_id: 5,
          buyer_name: 'Ana Cruz',
          buyer_email: 'ana@example.com',
          buyer_phone: '09171234567',
          contact_method: 'phone',
          notes: null,
          deposit_amount: 20000,
          created_at: now,
          expires_at: expires,
          updated_at: null,
          brand: 'Toyota',
          model: 'Vios',
          variant: 'G',
          model_year: 2024,
          price: 1000000,
          city_hub: 'Manila',
          car_status: 'reserved',
          primary_image: null,
        },
      ],
      rowCount: 1,
    },
  ];
  const client = {
    query: async (sql, params) => {
      capturedQueries.push({ sql, params });
      return responses.shift() || { rows: [], rowCount: 0 };
    },
    release: () => {},
  };
  const pool = {
    connect: async () => client,
    query: async (sql, params) => {
      capturedQueries.push({ sql, params });
      return responses.shift() || { rows: [], rowCount: 0 };
    },
  };
  const adapter = createPostgresReservationRepository(pool);
  const outcome = await adapter.placeHold({ carId: 1, userId: 5, buyer: BUYER });
  assert.equal(outcome.ok, true);
  assert.equal(outcome.reservation.id, 8);
  const voidCall = capturedQueries.find((q) => /UPDATE transactions SET status = 'void'/i.test(q.sql));
  assert.ok(voidCall, 'expected stale deposit void query');
  assert.deepEqual(voidCall.params, [[42]]);
});

test('an unexpected adapter error is not swallowed', async () => {
  const pool = makeMockPool([new Error('connection lost')]);
  const adapter = createPostgresReservationRepository(pool);
  await assert.rejects(
    () => adapter.placeHold({ carId: 1, userId: 5, buyer: BUYER }),
    /connection lost/
  );
});
