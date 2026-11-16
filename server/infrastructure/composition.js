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
const { config } = require('../config/env');
const { createHoldPolicy } = require('../domain/reservation/policy');

const holdPolicy = createHoldPolicy({
  reservationHours: config.business.reservationHours,
  depositRate: config.business.depositRate,
  commissionRate: config.business.commissionRate,
});

// Adapter selection: set DB_DRIVER=postgres to use the Postgres adapter.
// Default is MySQL (the production deploy path).
let reservationRepository;
if (process.env.DB_DRIVER === 'postgres') {
  const { createPgPool } = require('../config/pg');
  const { createPostgresReservationRepository } = require('../adapters/persistence/postgres/reservation-repository');
  reservationRepository = createPostgresReservationRepository(createPgPool());
} else {
  const { createMysqlReservationRepository } = require('../adapters/persistence/mysql/reservation-repository');
  reservationRepository = createMysqlReservationRepository();
}

const { createReserveCar } = require('../application/use-cases/reserve-car');
const reserveCar = createReserveCar({ repository: reservationRepository });

module.exports = { holdPolicy, reservationRepository, reserveCar };
