#!/usr/bin/env node
/**
 * Smoke test — boots the app in-process against the configured database and
 * asserts the contracted behaviour. Run with `npm run smoke`.
 * Exit code 0 = everything passed, 1 = something broke (fails CI too).
 */
process.env.NODE_ENV = 'test';

const app = require('../server/app');
const db = require('../server/config/db');

let passed = 0;
const failures = [];

function check(name, condition, detail) {
  if (condition) {
    passed += 1;
    console.log(`  ✓ ${name}`);
  } else {
    failures.push({ name, detail });
    console.log(`  ✗ ${name}${detail ? ` — ${detail}` : ''}`);
  }
}

async function get(base, path) {
  const res = await fetch(`${base}${path}`);
  let body = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  return { status: res.status, body };
}

async function main() {
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  console.log(`\nKaBuyo smoke test → ${base}\n`);

  // ── health ────────────────────────────────────────────────────────────
  const health = await get(base, '/api/health');
  check('GET /api/health → 200', health.status === 200);
  check('health reports a reachable database', health.body?.data?.database?.reachable === true);

  // ── cars ──────────────────────────────────────────────────────────────
  const all = await get(base, '/api/cars');
  check('GET /api/cars → 200', all.status === 200);
  check('returns the seeded inventory', all.body?.data?.total === 6, `total=${all.body?.data?.total}`);
  check('includes display labels', typeof all.body?.data?.items?.[0]?.priceLabel === 'string');

  const toyota = await get(base, '/api/cars?brand=Toyota');
  check('filter by brand', toyota.body?.data?.total === 3, `total=${toyota.body?.data?.total}`);

  const mpv = await get(base, '/api/cars?body=MPV / AUV');
  check('filter by body label ("MPV / AUV")', mpv.body?.data?.total === 2, `total=${mpv.body?.data?.total}`);

  const search = await get(base, '/api/cars?q=fortuner');
  check('case-insensitive search', search.body?.data?.total === 1, `total=${search.body?.data?.total}`);

  const cheap = await get(base, '/api/cars?sort=price-asc');
  check(
    'sort by price ascending',
    cheap.body?.data?.items?.[0]?.price === 435000,
    `first=${cheap.body?.data?.items?.[0]?.price}`
  );

  const banded = await get(base, '/api/cars?minPrice=500000&maxPrice=1000000');
  check('price band filter', banded.body?.data?.total === 3, `total=${banded.body?.data?.total}`);

  // ── facets ────────────────────────────────────────────────────────────
  const facets = await get(base, '/api/cars/facets');
  check('GET /api/cars/facets → 200', facets.status === 200);
  check('facet total matches inventory', facets.body?.data?.total === 6);
  check('facet brand counts present', (facets.body?.data?.brands || []).length === 3);
  check(
    'facet counts sum to inventory',
    (facets.body?.data?.bodyTypes || []).reduce((sum, f) => sum + f.count, 0) === 6
  );

  // ── detail + hold ─────────────────────────────────────────────────────
  const detail = await get(base, '/api/cars/4');
  check('GET /api/cars/4 → 200', detail.status === 200);
  check('reserved car exposes its active hold', detail.body?.data?.hold !== null);
  check('hold reports hours remaining', detail.body?.data?.hold?.hoursLeft === 34, `hours=${detail.body?.data?.hold?.hoursLeft}`);

  const missing = await get(base, '/api/cars/99999');
  check('unknown car → 404', missing.status === 404);
  check('404 uses the error envelope', missing.body?.error?.code === 'NOT_FOUND');

  // ── compare + reviews ─────────────────────────────────────────────────
  const compare = await get(base, '/api/cars/compare?ids=1,6');
  check('compare returns both cars in order', compare.body?.data?.items?.map((c) => c.id).join(',') === '1,6');

  const reviews = await get(base, '/api/cars/1/reviews');
  check('published reviews readable', reviews.body?.data?.items?.length === 1);

  // ── auth guards ───────────────────────────────────────────────────────
  const me = await get(base, '/api/auth/me');
  check('anonymous /api/auth/me returns null user', me.body?.data?.user === null);

  const reservations = await get(base, '/api/reservations/me');
  check('reservations require a session → 401', reservations.status === 401);

  const admin = await get(base, '/api/admin/analytics/summary');
  check('admin analytics require admin → 401', admin.status === 401);

  // ── stubs are honest ──────────────────────────────────────────────────
  const login = await fetch(`${base}/api/auth/login`, { method: 'POST' });
  const loginBody = await login.json().catch(() => null);
  check('unbuilt login returns 501, not a fake success', login.status === 501 && loginBody?.error?.code === 'NOT_IMPLEMENTED');

  server.close();
  await db.close();

  console.log(`\n${passed} passed, ${failures.length} failed\n`);
  if (failures.length) process.exit(1);
}

main().catch((err) => {
  console.error('\n✖ smoke test crashed:', err.message);
  process.exit(1);
});
