#!/usr/bin/env node
/**
 * OWNER ONLY.  npm run db:reset
 *
 * Drops the database, recreates it, applies database/schema/schema.sql, then database/seeds/seed.sql.
 * This destroys every row in the shared database — teammates must never run
 * it. They get `npm run db:seed`, which is guarded and non-destructive.
 */
const { config } = require('../backend/src/shared/infrastructure/config/env.js');
const { mysql, connectionOptions, runSqlFile } = require('./_shared');

const DB = config.db.name;

(async () => {
  if (!/^[A-Za-z0-9_]+$/.test(DB)) {
    throw new Error(`Refusing to touch a database named "${DB}" — unsafe characters.`);
  }

  console.log(`→ ${config.db.host}:${config.db.port}  (${config.db.ssl ? 'TLS' : 'no TLS'})`);
  const admin = await mysql.createConnection(connectionOptions());

  console.log(`→ dropping database \`${DB}\``);
  await admin.query(`DROP DATABASE IF EXISTS \`${DB}\``);
  console.log(`→ creating database \`${DB}\``);
  await admin.query(
    `CREATE DATABASE \`${DB}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci`
  );
  await admin.end();

  const conn = await mysql.createConnection(connectionOptions({ database: DB }));
  const tables = await runSqlFile(conn, 'database/schema/schema.sql');
  console.log(`→ schema applied (${tables} statements)`);
  const seeded = await runSqlFile(conn, 'database/seeds/seed.sql');
  console.log(`→ seed applied (${seeded} statements)`);

  const [[cars]] = await conn.query('SELECT COUNT(*) AS n FROM cars');
  const [[users]] = await conn.query('SELECT COUNT(*) AS n FROM users');
  const [[holds]] = await conn.query("SELECT COUNT(*) AS n FROM reservations WHERE status = 'active'");
  console.log(`\n✔  ready — ${cars.n} cars, ${users.n} users, ${holds.n} active hold(s)`);
  console.log('   accounts: admin@kabuyo.ph / Admin123!   ·   buyer@kabuyo.ph / Buyer123!');

  await conn.end();
})().catch((err) => {
  console.error(`\n✖ db:reset failed — ${err.message}`);
  process.exit(1);
});
