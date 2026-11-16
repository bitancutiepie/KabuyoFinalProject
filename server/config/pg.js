/**
 * PostgreSQL pool — only used when DB_DRIVER=postgres.
 *
 * TiDB Cloud Starter (PostgreSQL compatible) requires TLS. We use
 * rejectUnauthorized: false so no CA file is needed; for a production-grade
 * setup, pin the CA via PG_CA and set rejectUnauthorized: true.
 */
const { Pool } = require('pg');

function createPgPool() {
  const host = process.env.PG_HOST;
  const port = Number(process.env.PG_PORT || 5432);
  const user = process.env.PG_USER;
  const password = process.env.PG_PASSWORD;
  const database = process.env.PG_DB || 'postgres';

  if (!host || !user || !password) {
    throw new Error('PG_HOST, PG_USER and PG_PASSWORD are required when DB_DRIVER=postgres');
  }

  return new Pool({
    host,
    port,
    user,
    password,
    database,
    ssl: { rejectUnauthorized: false },
    max: 5,
    idleTimeoutMillis: 60000,
    connectionTimeoutMillis: 20000,
  });
}

module.exports = { createPgPool };
