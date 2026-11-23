/**
 * Adapter conformance.
 *
 * Any ReservationRepository must expose the port's methods and translate the
 * persistence layer's errors into the port's outcome shape — never into HTTP
 * status codes. The MySQL adapter is exercised here against a fake model so
 * the test stays database-free; `npm run smoke` covers the real SQL.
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
  createMemoryReservationRepository,
} = require('../../backend/src/modules/reservations/adapters/outbound/persistence/memory/reservation-repository.js');
const {
  createMysqlReservationRepository,
} = require('../../backend/src/modules/reservations/adapters/outbound/persistence/mysql/reservation-repository.js');
const {
  createPostgresReservationRepository,
} = require('../../backend/src/modules/reservations/adapters/outbound/persistence/postgres/reservation-repository.js');
const { AppError } = require('../../backend/src/shared/domain/errors.js');

const BUYER = {
  name: 'Ana Cruz',
  email: 'ana@example.com',
  phone: '09171234567',
  contactMethod: 'phone',
};

test('all three adapters implement every method on the port', () => {
  const adapters = {
    memory: createMemoryReservationRepository(),
    mysql: createMysqlReservationRepository({
      create: async () => ({}),
      byId: async () => null,
      listForUser: async () => [],
    }),
    postgres: createPostgresReservationRepository({
      connect: async () => ({ query: async () => ({ rows: [] }), release: () => {} }),
      query: async () => ({ rows: [] }),
    }),
  };

  for (const [name, adapter] of Object.entries(adapters)) {
    for (const method of PORT_METHODS) {
      assert.equal(typeof adapter[method], 'function', `${name} adapter is missing ${method}()`);
    }
  }
});

test('the MySQL adapter maps model errors onto port outcomes', async () => {
  const adapter = createMysqlReservationRepository({
    create: async () => {
      throw new AppError('CAR_ALREADY_HELD', 'held', 409);
    },
    byId: async () => null,
    listForUser: async () => [],
  });

  const outcome = await adapter.placeHold({ carId: 1, userId: 5, buyer: BUYER });
  assert.deepEqual(outcome, { ok: false, code: 'CAR_ALREADY_HELD' });
});

test('the MySQL adapter returns the reservation on success', async () => {
  const adapter = createMysqlReservationRepository({
    create: async (input) => ({ id: 7, ref: 'KB-RES-0007', status: 'active', carId: input.carId }),
    byId: async (id) => ({ id }),
    listForUser: async () => [],
  });

  const outcome = await adapter.placeHold({ carId: 3, userId: 5, buyer: BUYER });
  assert.equal(outcome.ok, true);
  assert.equal(outcome.reservation.ref, 'KB-RES-0007');
});

test('an unexpected adapter error is not swallowed', async () => {
  const adapter = createMysqlReservationRepository({
    create: async () => {
      throw new Error('connection lost');
    },
    byId: async () => null,
    listForUser: async () => [],
  });

  await assert.rejects(
    () => adapter.placeHold({ carId: 1, userId: 5, buyer: BUYER }),
    /connection lost/
  );
});
