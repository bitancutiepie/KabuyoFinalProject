/**
 * Boot sequence: validate env → verify the database → listen → start the
 * expiry sweeper. Fails loudly and immediately if the database is unreachable,
 * because every route depends on it.
 */
const { config } = require('./shared/infrastructure/config/env.js');
const app = require('./app.js');
const db = require('./shared/infrastructure/persistence/mysql/pool.js');
const {
  startExpirySweeper,
  stopExpirySweeper,
} = require('./modules/reservations/adapters/outbound/scheduler/expiry-sweeper.js');

let server;

async function boot() {
  try {
    const ping = await db.ping();
    console.log(
      `✔ database  ${config.db.host}:${config.db.port}/${config.db.name}  ` +
        `(${ping.ms} ms${config.db.ssl ? ', TLS' : ''})`
    );
  } catch (err) {
    console.error('✖ cannot reach the database');
    console.error(`  ${err.message}`);
    console.error('  Check DB_* values in .env — see .env.example for the local fallback.');
    process.exit(1);
  }

  server = app.listen(config.port, () => {
    console.log(`✔ KaBuyo    http://localhost:${config.port}`);
    console.log(`  API       http://localhost:${config.port}/api/health`);
    console.log(`  Site      http://localhost:${config.port}/index.html`);
    console.log(
      `  Env       ${config.env} · hold ${config.business.reservationHours}h · commission ${(config.business.commissionRate * 100).toFixed(1)}%`
    );
  });

  startExpirySweeper();
}

async function shutdown(signal) {
  console.log(`\n· ${signal} received, shutting down`);
  stopExpirySweeper();
  if (server) {
    await Promise.race([
      new Promise((resolve) => server.close(resolve)),
      new Promise((resolve) => setTimeout(resolve, 5000)),
    ]);
  }
  await db.close().catch(() => {});
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

boot();
