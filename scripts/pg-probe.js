/**
 * Probe TiDB Cloud PostgreSQL-compatible instance for SELECT ... FOR UPDATE.
 * Run: node scripts/pg-probe.js
 * Env: PG_HOST, PG_PORT, PG_USER, PG_PASSWORD, PG_DB (optional, defaults to 'postgres')
 */
const { Client } = require('pg');

const host = process.env.PG_HOST;
const port = Number(process.env.PG_PORT || 5432);
const user = process.env.PG_USER;
const password = process.env.PG_PASSWORD;
const database = process.env.PG_DB || 'postgres';

if (!host || !user || !password) {
  console.error('Missing PG_HOST, PG_USER, or PG_PASSWORD');
  process.exit(1);
}

const ssl = { rejectUnauthorized: false };

async function main() {
  // Connection A: holds the lock
  const a = new Client({ host, port, user, password, database, ssl });
  await a.connect();
  console.log('A connected');

  // Connection B: tries to acquire the same lock
  const b = new Client({ host, port, user, password, database, ssl });
  await b.connect();
  console.log('B connected');

  // Setup: create test table + insert row
  await a.query('DROP TABLE IF EXISTS _probe_lock');
  await a.query('CREATE TABLE _probe_lock (id INT PRIMARY KEY, val TEXT)');
  await a.query("INSERT INTO _probe_lock (id, val) VALUES (1, 'locked')");
  console.log('Test table created');

  // A acquires the lock
  await a.query('BEGIN');
  const aRes = await a.query('SELECT id, val FROM _probe_lock WHERE id = 1 FOR UPDATE');
  console.log('A acquired lock:', aRes.rows[0]);

  // B tries to acquire the same lock with a timeout
  await b.query('BEGIN');
  const start = Date.now();
  let blocked = false;
  let bResult = null;
  let bError = null;

  try {
    // Use a short statement timeout so we don't hang forever
    await b.query('SET statement_timeout = 3000'); // 3 seconds
    const bPromise = b.query('SELECT id, val FROM _probe_lock WHERE id = 1 FOR UPDATE');
    bResult = await Promise.race([
      bPromise,
      new Promise((resolve) => setTimeout(() => resolve('TIMEOUT'), 4000)),
    ]);
    if (bResult === 'TIMEOUT') {
      blocked = true;
      console.log('B did NOT get the lock within 3s — FOR UPDATE blocks (GOOD)');
    } else {
      console.log('B got the lock immediately — FOR UPDATE did NOT block (BAD for our use case)');
      console.log('B result:', bResult.rows);
    }
  } catch (err) {
    const elapsed = Date.now() - start;
    if (err.code === '57014' || /timeout/i.test(err.message)) {
      blocked = true;
      console.log(`B timed out after ${elapsed}ms — FOR UPDATE blocks (GOOD)`);
    } else {
      bError = err;
      console.log('B error:', err.message, 'code:', err.code);
    }
  }

  // Cleanup
  try { await b.query('ROLLBACK'); } catch (_) {}
  await a.query('ROLLBACK');
  await a.query('DROP TABLE _probe_lock');
  await a.end();
  await b.end();

  console.log('\n=== RESULT ===');
  if (blocked) {
    console.log('PASS: SELECT ... FOR UPDATE blocks concurrent access. Safe to build the Postgres adapter.');
  } else if (bError) {
    console.log('ERROR during probe:', bError.message);
  } else {
    console.log('FAIL: SELECT ... FOR UPDATE did not block. The reserve path needs a different concurrency strategy for Postgres.');
  }
}

main().catch((err) => {
  console.error('Probe failed:', err.message);
  process.exit(1);
});
