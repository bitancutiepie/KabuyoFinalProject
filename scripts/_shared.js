/**
 * Shared helpers for the db scripts.
 */
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const { config } = require('../backend/src/shared/infrastructure/config/env.js');

const ROOT = path.resolve(__dirname, '..');

/**
 * Split a .sql file into individual statements.
 * Line comments are stripped; statements are separated by ";" at end of line.
 * Our schema/seed files never use ";" inside string literals, so this is safe.
 */
function splitStatements(sql) {
  const cleaned = sql
    .split(/\r?\n/)
    .filter((line) => !/^\s*--/.test(line))
    .join('\n');
  return cleaned
    .split(/;\s*(?:\r?\n|$)/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function connectionOptions(overrides = {}) {
  return {
    host: config.db.host,
    port: config.db.port,
    user: config.db.user,
    password: config.db.password,
    ssl: config.db.ssl
      ? { minVersion: 'TLSv1.2', rejectUnauthorized: config.db.sslVerify }
      : undefined,
    multipleStatements: false,
    timezone: 'Z',
    charset: 'utf8mb4',
    connectTimeout: 20000,
    ...overrides,
  };
}

async function runSqlFile(conn, file) {
  const full = path.join(ROOT, file);
  if (!fs.existsSync(full)) throw new Error(`SQL file not found: ${file}`);
  const statements = splitStatements(fs.readFileSync(full, 'utf8'));
  for (const sql of statements) {
    try {
      await conn.query(sql);
    } catch (err) {
      const first = sql.split(/\r?\n/).find((l) => l.trim()) || sql;
      throw new Error(`${file} failed near "${first.trim().slice(0, 90)}"\n  → ${err.message}`, {
        cause: err,
      });
    }
  }
  return statements.length;
}

module.exports = { ROOT, splitStatements, connectionOptions, runSqlFile, mysql };
