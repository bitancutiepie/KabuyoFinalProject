/**
 * MySQL pool. Works unchanged against local MySQL 8 or the hosted TiDB
 * endpoint — the only difference is what .env says.
 */
const mysql = require('mysql2/promise');
const { config } = require('../../config/env.js');

const pool = mysql.createPool({
  host: config.db.host,
  port: config.db.port,
  user: config.db.user,
  password: config.db.password,
  database: config.db.name,
  charset: 'utf8mb4',
  timezone: 'Z',
  waitForConnections: true,
  connectionLimit: config.db.pool,
  maxIdle: config.db.pool,
  // TiDB Cloud drops sockets idle longer than 30 minutes; recycling at 60s
  // keeps that from ever becoming a surprise mid-request.
  idleTimeout: config.db.idleMs,
  enableKeepAlive: true,
  queueLimit: 0,
  connectTimeout: 20000,
  ssl: config.db.ssl
    ? { minVersion: 'TLSv1.2', rejectUnauthorized: config.db.sslVerify }
    : undefined,
});

/** Round-trip the database. Used by /api/health and the boot sequence. */
async function ping() {
  const started = Date.now();
  const conn = await pool.getConnection();
  try {
    await conn.query('SELECT 1');
    return { ok: true, ms: Date.now() - started };
  } finally {
    conn.release();
  }
}

/** Rows for a SELECT. */
async function query(sql, params = []) {
  const [rows] = await pool.query(sql, params);
  return rows;
}

/** First row, or null. */
async function one(sql, params = []) {
  const rows = await query(sql, params);
  return rows.length ? rows[0] : null;
}

/** Result object (insertId, affectedRows) for a write. */
async function execute(sql, params = []) {
  const [result] = await pool.query(sql, params);
  return result;
}

/**
 * Run `fn(conn)` inside a transaction. Rolls back on any throw.
 * Needed for the reserve path: claim the car and write the hold atomically.
 */
async function transaction(fn) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

async function close() {
  await pool.end();
}

module.exports = { pool, ping, query, one, execute, transaction, close };
