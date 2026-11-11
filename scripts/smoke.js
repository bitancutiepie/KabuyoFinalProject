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

/** Fetch with an optional JSON body and cookie, returning the Set-Cookie jar. */
async function call(base, path, options = {}) {
  const headers = { 'X-Requested-With': 'fetch' };
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (options.cookie) headers.Cookie = options.cookie;

  const res = await fetch(`${base}${path}`, {
    method: options.method || 'GET',
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });

  let body = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }

  const raw = typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : [];
  const cookie = raw.map((line) => line.split(';')[0]).join('; ');

  return { status: res.status, body, cookie, rawCookies: raw };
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

  // ── auth: registration ────────────────────────────────────────────────
  const email = `smoke+${Date.now()}@kabuyo.test`;

  const weak = await call(base, '/api/auth/register', {
    method: 'POST',
    body: { fullName: 'Smoke Tester', email, password: 'short' },
  });
  check('register rejects a short password → 400', weak.status === 400);
  check('short password error is field-scoped', Boolean(weak.body?.error?.fields?.password));

  const reg = await call(base, '/api/auth/register', {
    method: 'POST',
    body: { fullName: 'Smoke Tester', email, password: 'SmokeTest123!' },
  });
  check('register → 201', reg.status === 201);
  check('register sets an httpOnly cookie', reg.rawCookies.some((c) => /HttpOnly/i.test(c)));
  check('register never returns a password hash', !JSON.stringify(reg.body).includes('$2b$'));
  const buyerCookie = reg.cookie;

  const dupe = await call(base, '/api/auth/register', {
    method: 'POST',
    body: { fullName: 'Smoke Tester', email: email.toUpperCase(), password: 'SmokeTest123!' },
  });
  check('duplicate email → 409, case-insensitive', dupe.status === 409);
  check('duplicate error is field-scoped', Boolean(dupe.body?.error?.fields?.email));

  const meAsBuyer = await call(base, '/api/auth/me', { cookie: buyerCookie });
  check('session cookie identifies the buyer', meAsBuyer.body?.data?.user?.email === email);

  // ── auth: login ───────────────────────────────────────────────────────
  const wrong = await call(base, '/api/auth/login', {
    method: 'POST',
    body: { email, password: 'WrongPass123!' },
  });
  check('wrong password → 401', wrong.status === 401);
  check('failure message is generic', wrong.body?.error?.message === 'Invalid email or password.');

  const unknown = await call(base, '/api/auth/login', {
    method: 'POST',
    body: { email: 'nobody@kabuyo.test', password: 'Whatever123!' },
  });
  check(
    'unknown email is indistinguishable from a wrong password',
    unknown.status === 401 && unknown.body?.error?.message === 'Invalid email or password.'
  );

  const login = await call(base, '/api/auth/login', {
    method: 'POST',
    body: { email, password: 'SmokeTest123!' },
  });
  check('valid login → 200', login.status === 200);
  check('login returns the signed-in user', login.body?.data?.user?.email === email);

  // ── auth: roles ───────────────────────────────────────────────────────
  const anonAdmin = await call(base, '/api/admin/analytics/summary');
  check('anonymous hitting admin analytics → 401', anonAdmin.status === 401);

  const buyerOnAdmin = await call(base, '/api/admin/analytics/summary', { cookie: buyerCookie });
  check('buyer hitting admin analytics → 403', buyerOnAdmin.status === 403);

  const adminLogin = await call(base, '/api/auth/login', {
    method: 'POST',
    body: { email: 'admin@kabuyo.ph', password: 'Admin123!' },
  });
  check(
    'seeded admin signs in',
    adminLogin.status === 200 && adminLogin.body?.data?.user?.role === 'admin'
  );

  const adminOnAdmin = await call(base, '/api/admin/analytics/summary', { cookie: adminLogin.cookie });
  check('admin passes the role gate (501 until Phase 5)', adminOnAdmin.status === 501);

  // ── auth: logout ──────────────────────────────────────────────────────
  const out = await call(base, '/api/auth/logout', { method: 'POST', cookie: buyerCookie });
  check('logout → 200', out.status === 200);
  check('logout clears the cookie', out.rawCookies.some((c) => /kabuyo_token=;/.test(c)));

  // ── guards on the rest of the surface ─────────────────────────────────
  const anon = await get(base, '/api/auth/me');
  check('anonymous /api/auth/me returns null user', anon.body?.data?.user === null);

  const reservations = await get(base, '/api/reservations/me');
  check('reservations require a session → 401', reservations.status === 401);

  server.close();

  // Remove the throwaway account this run created.
  await db.execute(
    'DELETE FROM audit_log WHERE user_id IN (SELECT id FROM users WHERE email = ?)',
    [email]
  );
  await db.execute('DELETE FROM users WHERE email = ?', [email]);

  await db.close();

  console.log(`\n${passed} passed, ${failures.length} failed\n`);
  if (failures.length) process.exit(1);
}

main().catch((err) => {
  console.error('\n✖ smoke test crashed:', err.message);
  process.exit(1);
});
