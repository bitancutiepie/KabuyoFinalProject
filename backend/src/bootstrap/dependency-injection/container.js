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
const { createMysqlReservationRepository } = require('../../modules/reservations/adapters/outbound/persistence/mysql/reservation-repository.simple.js');
const realModel = require('../../modules/reservations/adapters/outbound/persistence/mysql/reservation-repository.js');
const { createReserveCar } = require('../../modules/reservations/application/use-cases/reserve-car.js');

const holdPolicy = createHoldPolicy({
  reservationHours: config.business.reservationHours,
  depositRate: config.business.depositRate,
  commissionRate: config.business.commissionRate,
});

const reservationRepository = createMysqlReservationRepository(realModel);
const reserveCar = createReserveCar({ repository: reservationRepository });

module.exports = { holdPolicy, reservationRepository, reserveCar };
