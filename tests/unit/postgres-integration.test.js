/**
 * Integration test: Postgres adapter against a real TiDB PG instance.
 * Skipped automatically when PG_HOST is not set.
 * Run: PG_HOST=... PG_PORT=... PG_USER=... PG_PASSWORD=... node --test tests/unit/postgres-integration.test.js
 */
const test = require('node:test');
const assert = require('node:assert/strict');

const PG_HOST = process.env.PG_HOST;
const skip = !PG_HOST;

const { Pool } = require('pg');

const SCHEMA = `
DROP TABLE IF EXISTS transactions CASCADE;
DROP TABLE IF EXISTS reservations CASCADE;
DROP TABLE IF EXISTS car_images CASCADE;
DROP TABLE IF EXISTS cars CASCADE;

CREATE TABLE cars (
  id SERIAL PRIMARY KEY,
  brand TEXT NOT NULL,
  model TEXT NOT NULL,
  variant TEXT,
  model_year INT NOT NULL,
  price NUMERIC(12,2) NOT NULL,
  city_hub TEXT,
  status TEXT NOT NULL DEFAULT 'available'
);

CREATE TABLE car_images (
  id SERIAL PRIMARY KEY,
  car_id INT NOT NULL REFERENCES cars(id),
  url TEXT,
  is_primary BOOLEAN DEFAULT false
);

CREATE TABLE reservations (
  id SERIAL PRIMARY KEY,
  ref_no TEXT NOT NULL UNIQUE,
  car_id INT NOT NULL REFERENCES cars(id),
  user_id INT NOT NULL,
  buyer_name TEXT NOT NULL,
  buyer_email TEXT NOT NULL,
  buyer_phone TEXT NOT NULL,
  contact_method TEXT NOT NULL,
  notes TEXT,
  deposit_amount NUMERIC(12,2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  active_key INT,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX uq_reservations_active_car ON reservations (car_id, active_key) WHERE active_key IS NOT NULL;
CREATE UNIQUE INDEX uq_reservations_ref_no ON reservations (ref_no);

CREATE TABLE transactions (
  id SERIAL PRIMARY KEY,
  ref_no TEXT NOT NULL,
  receipt_no TEXT NOT NULL,
  reservation_id INT NOT NULL REFERENCES reservations(id),
  user_id INT NOT NULL,
  amount NUMERIC(12,2) NOT NULL,
  kind TEXT NOT NULL,
  status TEXT NOT NULL,
  paid_at TIMESTAMPTZ DEFAULT now()
);
`;

const BUYER = { name: 'Ana Cruz', email: 'ANA@Example.com', phone: '09171234567', contactMethod: 'phone', notes: null };
const POLICY = { reservationHours: 48, depositRate: 0.02, commissionRate: 0.065 };

test('Postgres integration: setup', { skip }, async () => {
  const pool = new Pool({
    host: PG_HOST,
    port: Number(process.env.PG_PORT || 5432),
    user: process.env.PG_USER,
    password: process.env.PG_PASSWORD,
    database: process.env.PG_DB || 'postgres',
    ssl: { rejectUnauthorized: false },
  });
  await pool.query(SCHEMA);
  await pool.query("INSERT INTO cars (brand, model, variant, model_year, price, city_hub, status) VALUES ('Toyota', 'Vios', 'G', 2024, 1000000, 'Manila', 'available')");
  await pool.query("INSERT INTO cars (brand, model, variant, model_year, price, city_hub, status) VALUES ('Honda', 'City', 'RS', 2023, 850000, 'Cebu', 'sold')");
  await pool.end();
});

test('Postgres integration: first buyer gets the hold', { skip }, async () => {
  const { createPostgresReservationRepository } = require('../../backend/src/modules/reservations/adapters/outbound/persistence/postgres/reservation-repository.js');
  const pool = new Pool({
    host: PG_HOST,
    port: Number(process.env.PG_PORT || 5432),
    user: process.env.PG_USER,
    password: process.env.PG_PASSWORD,
    database: process.env.PG_DB || 'postgres',
    ssl: { rejectUnauthorized: false },
  });
  const repo = createPostgresReservationRepository(pool);
  const outcome = await repo.placeHold({ carId: 1, userId: 5, buyer: BUYER, policy: POLICY });
  assert.equal(outcome.ok, true);
  assert.equal(outcome.reservation.deposit, 20000);
  assert.equal(outcome.reservation.status, 'active');
  await pool.end();
});

test('Postgres integration: second buyer is blocked', { skip }, async () => {
  const { createPostgresReservationRepository } = require('../../backend/src/modules/reservations/adapters/outbound/persistence/postgres/reservation-repository.js');
  const pool = new Pool({
    host: PG_HOST,
    port: Number(process.env.PG_PORT || 5432),
    user: process.env.PG_USER,
    password: process.env.PG_PASSWORD,
    database: process.env.PG_DB || 'postgres',
    ssl: { rejectUnauthorized: false },
  });
  const repo = createPostgresReservationRepository(pool);
  const outcome = await repo.placeHold({ carId: 1, userId: 6, buyer: BUYER, policy: POLICY });
  assert.equal(outcome.ok, false);
  assert.equal(outcome.code, 'CAR_ALREADY_HELD');
  await pool.end();
});

test('Postgres integration: sold car is refused', { skip }, async () => {
  const { createPostgresReservationRepository } = require('../../backend/src/modules/reservations/adapters/outbound/persistence/postgres/reservation-repository.js');
  const pool = new Pool({
    host: PG_HOST,
    port: Number(process.env.PG_PORT || 5432),
    user: process.env.PG_USER,
    password: process.env.PG_PASSWORD,
    database: process.env.PG_DB || 'postgres',
    ssl: { rejectUnauthorized: false },
  });
  const repo = createPostgresReservationRepository(pool);
  const outcome = await repo.placeHold({ carId: 2, userId: 5, buyer: BUYER, policy: POLICY });
  assert.equal(outcome.ok, false);
  assert.equal(outcome.code, 'CAR_UNAVAILABLE');
  await pool.end();
});

test('Postgres integration: findById and listForUser work', { skip }, async () => {
  const { createPostgresReservationRepository } = require('../../backend/src/modules/reservations/adapters/outbound/persistence/postgres/reservation-repository.js');
  const pool = new Pool({
    host: PG_HOST,
    port: Number(process.env.PG_PORT || 5432),
    user: process.env.PG_USER,
    password: process.env.PG_PASSWORD,
    database: process.env.PG_DB || 'postgres',
    ssl: { rejectUnauthorized: false },
  });
  const repo = createPostgresReservationRepository(pool);
  const found = await repo.findById(1);
  assert.ok(found);
  assert.ok(found.ref.startsWith('KB-RES'));
  const list = await repo.listForUser(5);
  assert.equal(list.length, 1);
  await pool.end();
});

test('Postgres integration: cleanup', { skip }, async () => {
  const pool = new Pool({
    host: PG_HOST,
    port: Number(process.env.PG_PORT || 5432),
    user: process.env.PG_USER,
    password: process.env.PG_PASSWORD,
    database: process.env.PG_DB || 'postgres',
    ssl: { rejectUnauthorized: false },
  });
  await pool.query('DROP TABLE IF EXISTS transactions CASCADE');
  await pool.query('DROP TABLE IF EXISTS reservations CASCADE');
  await pool.query('DROP TABLE IF EXISTS car_images CASCADE');
  await pool.query('DROP TABLE IF EXISTS cars CASCADE');
  await pool.end();
  console.log('Cleanup done');
});
