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
const { createMysqlReservationRepository } = require('../adapters/persistence/mysql/reservation-repository');
const { createReserveCar } = require('../application/use-cases/reserve-car');

const holdPolicy = createHoldPolicy({
  reservationHours: config.business.reservationHours,
  depositRate: config.business.depositRate,
  commissionRate: config.business.commissionRate,
});

const reservationRepository = createMysqlReservationRepository();

const reserveCar = createReserveCar({ repository: reservationRepository });

module.exports = { holdPolicy, reservationRepository, reserveCar };
