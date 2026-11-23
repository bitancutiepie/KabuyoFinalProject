#!/usr/bin/env node
/**
 * SAFE FOR EVERYONE.  npm run db:seed
 *
 * Adds the starter rows only if the database is empty. Re-running it does
 * nothing, so it can never wipe a teammate's work.
 * Use `npm run db:seed -- --force` (owner only) to delete and reload the
 * demo rows — that still leaves the schema in place.
 */
const { config } = require('../backend/src/shared/infrastructure/config/env.js');
const { mysql, connectionOptions, runSqlFile } = require('./_shared');

const force = process.argv.includes('--force');

(async () => {
  const conn = await mysql.createConnection(connectionOptions({ database: config.db.name }));

  const [[{ n }]] = await conn.query('SELECT COUNT(*) AS n FROM cars');

  if (n > 0 && !force) {
    console.log(`↷ database already has ${n} car(s) — nothing to do.`);
    console.log('  (owner only) npm run db:seed -- --force  to reload the demo rows');
    await conn.end();
    return;
  }

  if (n > 0) {
    console.log('→ --force: clearing existing rows');
    const order = [
      'audit_log',
      'transactions',
      'reviews',
      'test_drives',
      'inquiries',
      'sell_photos',
      'sell_submissions',
      'reservations',
      'car_images',
      'cars',
      'users',
    ];
    for (const table of order) {
      await conn.query(`DELETE FROM \`${table}\``);
    }
    await conn.query('ALTER TABLE users AUTO_INCREMENT = 1');
    await conn.query('ALTER TABLE cars AUTO_INCREMENT = 1');
  }

  const count = await runSqlFile(conn, 'database/seeds/seed.sql');
  const [[cars]] = await conn.query('SELECT COUNT(*) AS n FROM cars');
  console.log(`✔  seeded — ${count} statements, ${cars.n} cars`);
  await conn.end();
})().catch((err) => {
  console.error(`✖ db:seed failed — ${err.message}`);
  process.exit(1);
});
