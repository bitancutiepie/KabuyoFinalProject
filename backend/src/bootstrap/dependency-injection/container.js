/**
 * Composition root.
 *
 * The only place that knows which concrete adapter is in play. Everything
 * below it (domain, use cases, ports) is adapter-agnostic; everything above it
 * (routes) asks for a ready-made use case.
 *
 * Swapping MySQL for Postgres is meant to happen here:
 *
 *   const repository = process.env.DB_DRIVER === 'postgres'
 *     ? createPostgresReservationRepository(pgPool)
 *     : createMysqlReservationRepository();
 */
const { config } = require('../../shared/infrastructure/config/env.js');
const { createHoldPolicy } = require('../../modules/reservations/domain/policy.js');
const {
  createReserveCar,
} = require('../../modules/reservations/application/use-cases/reserve-car.js');

const holdPolicy = createHoldPolicy({
  reservationHours: config.business.reservationHours,
  depositRate: config.business.depositRate,
  commissionRate: config.business.commissionRate,
});

// Adapter selection: set DB_DRIVER=postgres to use the Postgres adapter.
// Default is MySQL (the production deploy path).
let reservationRepository;
if (process.env.DB_DRIVER === 'postgres') {
  const { createPgPool } = require('../../shared/infrastructure/persistence/postgres/pool.js');
  const {
    createPostgresReservationRepository,
  } = require('../../modules/reservations/adapters/outbound/persistence/postgres/reservation-repository.js');
  reservationRepository = createPostgresReservationRepository(createPgPool());
} else if (process.env.DB_DRIVER === 'memory') {
  const {
    createMemoryReservationRepository,
  } = require('../../modules/reservations/adapters/outbound/persistence/memory/reservation-repository.js');
  reservationRepository = createMemoryReservationRepository();
} else {
  const {
    createMysqlReservationRepository,
  } = require('../../modules/reservations/adapters/outbound/persistence/mysql/reservation-repository.js');
  reservationRepository = createMysqlReservationRepository();
}

const reserveCar = createReserveCar({ repository: reservationRepository });

module.exports = { holdPolicy, reservationRepository, reserveCar };
