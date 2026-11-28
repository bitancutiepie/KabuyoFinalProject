#!/usr/bin/env node
/**
 * Smoke test — boots the app in-process against the configured database and
 * asserts the contracted behaviour. Run with `npm run smoke`.
 * Exit code 0 = everything passed, 1 = something broke (fails CI too).
 */
process.env.NODE_ENV = 'test';

const fs = require('fs');
const path = require('path');
const app = require('../backend/src/app.js');
const db = require('../backend/src/shared/infrastructure/persistence/mysql/pool.js');
const { uploadDir } = require('../backend/src/shared/infrastructure/http/upload.js');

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
  let body;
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

  let body;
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
  check(
    'returns the seeded inventory',
    (all.body?.data?.total || 0) >= 6,
    `total=${all.body?.data?.total}`
  );
  check('includes display labels', typeof all.body?.data?.items?.[0]?.priceLabel === 'string');

  const toyota = await get(base, '/api/cars?brand=Toyota');
  check(
    'filter by brand',
    (toyota.body?.data?.total || 0) >= 1,
    `total=${toyota.body?.data?.total}`
  );

  const mpv = await get(base, '/api/cars?body=MPV / AUV');
  check(
    'filter by body label ("MPV / AUV")',
    (mpv.body?.data?.total || 0) >= 1,
    `total=${mpv.body?.data?.total}`
  );

  const search = await get(base, '/api/cars?q=fortuner');
  check(
    'case-insensitive search',
    (search.body?.data?.total || 0) >= 1,
    `total=${search.body?.data?.total}`
  );

  const cheap = await get(base, '/api/cars?sort=price-asc');
  const cheapItems = cheap.body?.data?.items || [];
  check(
    'sort by price ascending',
    cheapItems.length >= 2 ? cheapItems[0].price <= cheapItems[1].price : cheapItems.length > 0,
    `first=${cheapItems[0]?.price}`
  );

  const banded = await get(base, '/api/cars?minPrice=500000&maxPrice=1000000');
  check(
    'price band filter',
    (banded.body?.data?.total || 0) >= 1,
    `total=${banded.body?.data?.total}`
  );

  // ── facets ────────────────────────────────────────────────────────────
  const facets = await get(base, '/api/cars/facets');
  check('GET /api/cars/facets → 200', facets.status === 200);
  check('facet total matches inventory', facets.body?.data?.total === all.body?.data?.total);
  check('facet brand counts present', (facets.body?.data?.brands || []).length >= 1);
  check(
    'facet counts sum to inventory',
    (facets.body?.data?.bodyTypes || []).reduce((sum, f) => sum + f.count, 0) ===
      facets.body?.data?.total
  );

  // ── detail ────────────────────────────────────────────────────────────
  const detail = await get(base, '/api/cars/4');
  check('GET /api/cars/4 → 200', detail.status === 200);
  // The seeded demo hold expires 34 hours after seeding, so its presence is a
  // fact about when the database was seeded — not something to assert here.
  // The live hold behaviour is covered by the reservations block below, which
  // creates its own hold and cleans it up.
  check(
    'detail returns a well-formed hold field',
    detail.body?.data?.hold === null ||
      (detail.body?.data?.hold?.hoursLeft > 0 && detail.body?.data?.hold?.hoursLeft <= 48)
  );

  const missing = await get(base, '/api/cars/99999');
  check('unknown car → 404', missing.status === 404);
  check('404 uses the error envelope', missing.body?.error?.code === 'NOT_FOUND');

  // ── compare + reviews ─────────────────────────────────────────────────
  const compare = await get(base, '/api/cars/compare?ids=1,6');
  check(
    'compare returns both cars in order',
    compare.body?.data?.items?.map((c) => c.id).join(',') === '1,6'
  );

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
  check(
    'register sets an httpOnly cookie',
    reg.rawCookies.some((c) => /HttpOnly/i.test(c))
  );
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

  const adminOnAdmin = await call(base, '/api/admin/analytics/summary', {
    cookie: adminLogin.cookie,
  });
  check('admin passes the role gate → 200', adminOnAdmin.status === 200);

  // ── reservations: the 48-hour hold ────────────────────────────────────
  const noPhone = await call(base, '/api/reservations', {
    method: 'POST',
    cookie: buyerCookie,
    body: { carId: 1 },
  });
  check(
    'reserving without a phone → 400, field-scoped',
    noPhone.status === 400 && Boolean(noPhone.body?.error?.fields?.buyerPhone)
  );

  const hold = await call(base, '/api/reservations', {
    method: 'POST',
    cookie: buyerCookie,
    body: {
      carId: 1,
      buyerName: 'Smoke Tester',
      buyerEmail: 'smoke@kabuyo.test',
      buyerPhone: '+63 917 000 0000',
      contactMethod: 'phone',
      notes: 'smoke run',
    },
  });
  check('place a hold → 201', hold.status === 201);
  const reservation = hold.body?.data?.reservation;
  check('hold returns a receipt-style reference', /^KB-RES-\d{6}$/.test(reservation?.ref || ''));
  check('deposit is 2% of the list price', reservation?.deposit === 14400);
  check('hold has ~48 hours left', reservation?.hoursLeft >= 47 && reservation?.hoursLeft <= 48);
  check('hold reports the remaining balance', reservation?.balance === 705600);

  const heldCar = await call(base, `/api/cars/1`);
  check('the car is now marked reserved', heldCar.body?.data?.status === 'reserved');
  check('the car exposes its active hold', Boolean(heldCar.body?.data?.hold));

  const conflict = await call(base, '/api/reservations', {
    method: 'POST',
    cookie: buyerCookie,
    body: { carId: 1, buyerPhone: '+63 917 000 0001' },
  });
  check(
    'second hold on the same car → 409 CAR_ALREADY_HELD',
    conflict.body?.error?.code === 'CAR_ALREADY_HELD'
  );

  const mine = await call(base, '/api/reservations/me', { cookie: buyerCookie });
  check('my reservations lists the hold', mine.body?.data?.items?.length === 1);
  check('my reservations counts it as active', mine.body?.data?.counts?.active === 1);

  const receipt = await call(base, `/api/reservations/${reservation.ref}/receipt`, {
    cookie: buyerCookie,
  });
  check('receipt → 200', receipt.status === 200);
  check('receipt carries the deposit line', receipt.body?.data?.receipt?.payment?.amount === 14400);
  check(
    'receipt is sealed as simulated',
    receipt.body?.data?.receipt?.payment?.status === 'simulated_paid'
  );

  const strangerReceipt = await call(base, '/api/reservations/KB-RES-000000/receipt', {
    cookie: buyerCookie,
  });
  check("someone else's/unknown reference → 404", strangerReceipt.status === 404);

  const cancelled = await call(base, `/api/reservations/${reservation.id}/cancel`, {
    method: 'PATCH',
    cookie: buyerCookie,
  });
  check('cancel → 200', cancelled.status === 200);
  check('cancel closes the hold', cancelled.body?.data?.reservation?.status === 'cancelled');

  const freeAgain = await call(base, '/api/cars/1');
  check('cancelling releases the car', freeAgain.body?.data?.status === 'available');
  check('the release clears the hold', freeAgain.body?.data?.hold === null);

  const cancelTwice = await call(base, `/api/reservations/${reservation.id}/cancel`, {
    method: 'PATCH',
    cookie: buyerCookie,
  });
  check(
    'cancelling twice → 409 RESERVATION_CLOSED',
    cancelTwice.body?.error?.code === 'RESERVATION_CLOSED'
  );

  // Admin can also release a hold via PATCH /api/admin/reservations/:id.
  const adminTargetHold = await call(base, '/api/reservations', {
    method: 'POST',
    cookie: buyerCookie,
    body: { carId: 1, buyerPhone: '+63 917 000 0004' },
  });
  check('place a hold for admin release test → 201', adminTargetHold.status === 201);
  const adminReleased = await call(
    base,
    `/api/admin/reservations/${adminTargetHold.body?.data?.reservation?.id}`,
    {
      method: 'PATCH',
      cookie: adminLogin.cookie,
      body: { status: 'cancelled' },
    }
  );
  check('admin PATCH /api/admin/reservations/:id cancel → 200', adminReleased.status === 200);
  check(
    'admin cancel marks reservation cancelled',
    adminReleased.body?.data?.reservation?.status === 'cancelled'
  );
  const freeAfterAdminCancel = await call(base, '/api/cars/1');
  check(
    'admin cancel returns vehicle to available',
    freeAfterAdminCancel.body?.data?.status === 'available'
  );

  // Reserve again, then finish the purchase, so both terminal states are real.
  const second = await call(base, '/api/reservations', {
    method: 'POST',
    cookie: buyerCookie,
    body: { carId: 1, buyerPhone: '+63 917 000 0002' },
  });
  check('the car can be reserved again after a cancel → 201', second.status === 201);

  const completed = await call(
    base,
    `/api/reservations/${second.body?.data?.reservation?.id}/complete`,
    {
      method: 'PATCH',
      cookie: buyerCookie,
    }
  );
  check('complete → 200', completed.status === 200);
  check(
    'complete closes the hold as completed',
    completed.body?.data?.reservation?.status === 'completed'
  );

  const soldCar = await call(base, '/api/cars/1');
  check('completing a sale marks the car sold', soldCar.body?.data?.status === 'sold');
  check(
    'a sold car refuses a new hold',
    (
      await call(base, '/api/reservations', {
        method: 'POST',
        cookie: buyerCookie,
        body: { carId: 1, buyerPhone: '+63 917 000 0003' },
      })
    ).body?.error?.code === 'CAR_UNAVAILABLE'
  );

  // ── consignment (sell) submissions ────────────────────────────────────
  function buildForm(overrides = {}) {
    const form = new FormData();
    const base = {
      brand: 'Toyota',
      model: 'Fortuner',
      year: '2019',
      mileage: '48,000',
      price: '1,250,000',
      transmission: 'automatic',
      fuel: 'diesel',
      condition: 'excellent',
      sellerName: 'Smoke Tester',
      sellerContact: '+63 917 000 0000',
      sellerEmail: 'smoke@kabuyo.test',
      consent: 'on',
      ...overrides,
    };
    Object.entries(base).forEach(([key, value]) => {
      if (value !== null) form.append(key, value);
    });
    form.append(
      'photos',
      new Blob([Buffer.from('fake-jpeg-bytes')], { type: 'image/jpeg' }),
      'front.jpg'
    );
    form.append('shotTypes', 'front-straight');
    return form;
  }

  const noVehicle = await fetch(`${base}/api/sell-submissions`, {
    method: 'POST',
    body: buildForm({ brand: '' }),
  });
  const noVehicleBody = await noVehicle.json();
  check('consignment without a brand → 400', noVehicle.status === 400);
  check('consignment error is field-scoped', Boolean(noVehicleBody?.error?.fields?.brand));

  const noPhoto = new FormData();
  noPhoto.append('brand', 'Toyota');
  noPhoto.append('model', 'Fortuner');
  noPhoto.append('year', '2019');
  noPhoto.append('price', '1250000');
  noPhoto.append('sellerName', 'Smoke Tester');
  noPhoto.append('sellerContact', '+63 917 000 0000');
  noPhoto.append('sellerEmail', 'smoke@kabuyo.test');
  noPhoto.append('consent', 'on');
  const photoMissing = await fetch(`${base}/api/sell-submissions`, {
    method: 'POST',
    body: noPhoto,
  });
  const photoMissingBody = await photoMissing.json();
  check('consignment without a photo → 400', photoMissing.status === 400);
  check('photo error is field-scoped', Boolean(photoMissingBody?.error?.fields?.photos));

  const sellRes = await fetch(`${base}/api/sell-submissions`, {
    method: 'POST',
    body: buildForm(),
    headers: { Cookie: buyerCookie },
  });
  const sellBody = await sellRes.json();
  const submission = sellBody?.data?.submission;
  check('consignment submission → 201', sellRes.status === 201);
  check('submission returns a reference', /^KB-SELL-\d{6}$/.test(submission?.ref || ''));
  check('commission is 6.5% of the asking price', submission?.pricing?.commissionAmount === 81250);
  check(
    'net payout is the asking price minus commission',
    submission?.pricing?.netPayout === 1168750
  );
  check('submission stores the photo', submission?.photos === 1);

  const mineSell = await call(base, '/api/sell-submissions/me', { cookie: buyerCookie });
  check(
    'my consignments list the submission',
    (mineSell.body?.data?.items || []).some((s) => s.ref === submission.ref)
  );

  const peekSell = await call(base, `/api/sell-submissions/${submission.ref}`, {
    cookie: adminLogin.cookie,
  });
  check('admin can read a submission by reference', peekSell.status === 200);

  // ── inquiries, test drives, reviews ───────────────────────────────────
  const inquiry = await call(base, '/api/inquiries', {
    method: 'POST',
    cookie: buyerCookie,
    body: {
      name: 'Smoke Tester',
      email: 'smoke@kabuyo.test',
      message: 'Is this unit still available for viewing this weekend?',
      carId: 1,
    },
  });
  check('inquiry → 201', inquiry.status === 201);
  check(
    'inquiry returns a reference',
    /^KB-INQ-\d{6}$/.test(inquiry.body?.data?.inquiry?.ref || '')
  );

  const shortInquiry = await call(base, '/api/inquiries', {
    method: 'POST',
    body: { name: 'Smoke Tester', email: 'smoke@kabuyo.test', message: 'hi' },
  });
  check(
    'one-word inquiry → 400, field-scoped',
    shortInquiry.status === 400 && Boolean(shortInquiry.body?.error?.fields?.message)
  );

  const phantomCar = await call(base, '/api/inquiries', {
    method: 'POST',
    body: {
      name: 'Smoke Tester',
      email: 'smoke@kabuyo.test',
      message: 'About a car that is not in the database.',
      carId: 9999,
    },
  });
  check('inquiry about a missing car → 404', phantomCar.status === 404);

  const testDrive = await call(base, '/api/test-drives', {
    method: 'POST',
    cookie: buyerCookie,
    body: {
      name: 'Smoke Tester',
      email: 'smoke@kabuyo.test',
      phone: '+63 917 000 0000',
      carId: 1,
      preferredDate: '2099-01-15',
      preferredTime: 'morning',
    },
  });
  check('test drive request → 201', testDrive.status === 201);
  check(
    'test drive returns a reference',
    /^KB-TD-\d{6}$/.test(testDrive.body?.data?.testDrive?.ref || '')
  );

  const pastDrive = await call(base, '/api/test-drives', {
    method: 'POST',
    body: {
      name: 'Smoke Tester',
      email: 'smoke@kabuyo.test',
      phone: '+63 917 000 0000',
      preferredDate: '2001-01-01',
    },
  });
  check(
    'test drive in the past → 400',
    pastDrive.status === 400 && Boolean(pastDrive.body?.error?.fields?.preferredDate)
  );

  const before = await get(base, '/api/cars/1/reviews');
  const review = await call(base, '/api/reviews', {
    method: 'POST',
    cookie: buyerCookie,
    body: { carId: 1, rating: 5, body: 'Spotless unit, the handover was painless.' },
  });
  check('posting a review → 201', review.status === 201);
  check('a new review is queued, not published', review.body?.data?.review?.status === 'pending');

  const after = await get(base, '/api/cars/1/reviews');
  check(
    'a pending review is not visible to the public',
    (after.body?.data?.items || []).length === (before.body?.data?.items || []).length
  );

  const duplicateReview = await call(base, '/api/reviews', {
    method: 'POST',
    cookie: buyerCookie,
    body: { carId: 1, rating: 4 },
  });
  check('reviewing the same car twice → 409', duplicateReview.status === 409);
  check(
    'the duplicate error keeps the same envelope',
    duplicateReview.body?.error?.code === 'ALREADY_REVIEWED'
  );

  const badRating = await call(base, '/api/reviews', {
    method: 'POST',
    cookie: buyerCookie,
    body: { carId: 1, rating: 9 },
  });
  check('rating outside 1-5 → 400', badRating.status === 400);

  // ── admin: analytics, inventory, moderation ───────────────────────────
  const anonSummary = await call(base, '/api/admin/analytics/summary');
  check('anonymous dashboard → 401', anonSummary.status === 401);

  const buyerSummary = await call(base, '/api/admin/analytics/summary', { cookie: buyerCookie });
  check('buyer dashboard → 403', buyerSummary.status === 403);

  const summary = await call(base, '/api/admin/analytics/summary', { cookie: adminLogin.cookie });
  check('admin dashboard summary → 200', summary.status === 200);
  const kpis = summary.body?.data?.kpis;
  check(
    'summary carries the KPI block',
    typeof kpis?.listed === 'number' && typeof kpis?.revenue === 'number'
  );
  check(
    'summary carries every chart feed',
    Boolean(
      summary.body?.data?.charts?.sales &&
      summary.body?.data?.charts?.topBrands &&
      summary.body?.data?.charts?.inventory &&
      summary.body?.data?.charts?.priceBands &&
      summary.body?.data?.charts?.funnel
    )
  );
  check(
    'the funnel reports a sell-through rate',
    typeof summary.body?.data?.charts?.funnel?.sellThrough === 'number'
  );

  const inventory = await call(base, '/api/admin/cars', { cookie: adminLogin.cookie });
  check(
    'admin inventory list → 200',
    inventory.status === 200 && (inventory.body?.data?.items || []).length >= 6
  );

  const newCar = await call(base, '/api/admin/cars', {
    method: 'POST',
    cookie: adminLogin.cookie,
    body: {
      stockNo: 'SMOKE-001',
      brand: 'Toyota',
      model: 'Wigo',
      variant: 'G',
      year: 2022,
      price: 610000,
      bodyType: 'hatchback',
      mileageKm: 12000,
    },
  });
  check('admin can add a vehicle → 201', newCar.status === 201);
  const createdCar = newCar.body?.data?.car;
  check('a new vehicle defaults to available', createdCar?.status === 'available');

  const dupeStock = await call(base, '/api/admin/cars', {
    method: 'POST',
    cookie: adminLogin.cookie,
    body: {
      stockNo: 'SMOKE-001',
      brand: 'Toyota',
      model: 'Wigo',
      year: 2022,
      price: 610000,
      bodyType: 'hatchback',
    },
  });
  check('duplicate stock number → 409', dupeStock.status === 409);

  const lockedStock = await call(base, `/api/admin/cars/${createdCar.id}`, {
    method: 'PATCH',
    cookie: adminLogin.cookie,
    body: { stockNo: 'SMOKE-999' },
  });
  check('a stock number cannot be rewritten → 400', lockedStock.status === 400);

  const adminSoldCar = await call(base, `/api/admin/cars/${createdCar.id}/status`, {
    method: 'PATCH',
    cookie: adminLogin.cookie,
    body: { status: 'sold' },
  });
  check('admin can mark a vehicle sold', adminSoldCar.body?.data?.car?.status === 'sold');

  const adminHiddenCar = await call(base, `/api/admin/cars/${createdCar.id}`, {
    method: 'DELETE',
    cookie: adminLogin.cookie,
  });
  check(
    'removing a vehicle hides it instead of deleting it',
    adminHiddenCar.body?.data?.car?.status === 'hidden'
  );

  const publicAfterHide = await call(base, '/api/cars?q=Wigo', {});
  check(
    'a hidden vehicle leaves the public inventory',
    (publicAfterHide.body?.data?.items || []).every((car) => car.stockNo !== 'SMOKE-001')
  );

  const pendingReviews = await call(base, '/api/admin/reviews?status=pending', {
    cookie: adminLogin.cookie,
  });
  const queued = (pendingReviews.body?.data?.items || []).find(
    (row) => row.authorName === 'Smoke Tester'
  );
  check('the review queue shows the pending review', Boolean(queued));

  const published = await call(base, `/api/admin/reviews/${queued.id}`, {
    method: 'PATCH',
    cookie: adminLogin.cookie,
    body: { status: 'published' },
  });
  check('admin can publish a review', published.status === 200);

  const afterPublish = await get(base, '/api/cars/1/reviews');
  check(
    'publishing makes the review public',
    (afterPublish.body?.data?.items || []).length === (before.body?.data?.items || []).length + 1
  );

  const hiddenReview = await call(base, `/api/admin/reviews/${queued.id}`, {
    method: 'PATCH',
    cookie: adminLogin.cookie,
    body: { status: 'hidden' },
  });
  check('admin can hide a review again', hiddenReview.status === 200);

  const afterHide = await get(base, '/api/cars/1/reviews');
  check(
    'a hidden review disappears from the site',
    (afterHide.body?.data?.items || []).length === (before.body?.data?.items || []).length
  );

  const queueReservations = await call(base, '/api/admin/reservations', {
    cookie: adminLogin.cookie,
  });
  check('admin reservation ledger → 200', Array.isArray(queueReservations.body?.data?.items));

  const queueConsignments = await call(base, '/api/admin/sell-submissions', {
    cookie: adminLogin.cookie,
  });
  check('admin consignment queue → 200', Array.isArray(queueConsignments.body?.data?.items));

  const queueInbox = await call(base, '/api/admin/inquiries', { cookie: adminLogin.cookie });
  check('admin inquiry inbox → 200', Array.isArray(queueInbox.body?.data?.items));

  const queueTestDrives = await call(base, '/api/admin/test-drives', { cookie: adminLogin.cookie });
  check('admin test drives queue → 200', Array.isArray(queueTestDrives.body?.data?.items));
  const tdItems = queueTestDrives.body?.data?.items || [];
  check(
    'admin test drives dates are ISO formatted (YYYY-MM-DD)',
    tdItems.every((item) => !item.preferredDate || /^\d{4}-\d{2}-\d{2}$/.test(item.preferredDate))
  );

  // ── auth: logout ──────────────────────────────────────────────────────
  const out = await call(base, '/api/auth/logout', { method: 'POST', cookie: buyerCookie });
  check('logout → 200', out.status === 200);
  check(
    'logout clears the cookie',
    out.rawCookies.some((c) => /kabuyo_token=;/.test(c))
  );

  // ── guards on the rest of the surface ─────────────────────────────────
  const anon = await get(base, '/api/auth/me');
  check('anonymous /api/auth/me returns null user', anon.body?.data?.user === null);

  const reservations = await get(base, '/api/reservations/me');
  check('reservations require a session → 401', reservations.status === 401);

  server.close();

  // Remove everything this run created, in FK order. The smoke buyer's holds
  // must go before the account, otherwise ON DELETE SET NULL orphans them.
  const smokeUser = await db.one('SELECT id FROM users WHERE email = ?', [email]);
  if (smokeUser) {
    const touchedCars = (
      await db.query('SELECT DISTINCT car_id FROM reservations WHERE user_id = ?', [smokeUser.id])
    ).map((row) => row.car_id);

    await db.execute(
      'DELETE FROM transactions WHERE reservation_id IN (SELECT id FROM reservations WHERE user_id = ?)',
      [smokeUser.id]
    );
    await db.execute('DELETE FROM reservations WHERE user_id = ?', [smokeUser.id]);

    // Consignments: unlink the photos on disk before the rows go, otherwise the
    // uploads directory fills with files nothing points at.
    const uploads = await db.query(
      `SELECT p.file_path FROM sell_photos p
       JOIN sell_submissions s ON s.id = p.submission_id
       WHERE s.user_id = ?`,
      [smokeUser.id]
    );
    uploads.forEach((row) => {
      const file = path.join(uploadDir, path.basename(row.file_path));
      try {
        fs.unlinkSync(file);
      } catch {
        /* already gone */
      }
    });
    await db.execute('DELETE FROM sell_submissions WHERE user_id = ?', [smokeUser.id]);

    await db.execute('DELETE FROM inquiries WHERE user_id = ?', [smokeUser.id]);
    await db.execute('DELETE FROM test_drives WHERE user_id = ?', [smokeUser.id]);
    await db.execute('DELETE FROM reviews WHERE user_id = ?', [smokeUser.id]);
    await db.execute("DELETE FROM cars WHERE stock_no LIKE 'SMOKE-%'");

    // Leave the showroom exactly as this run found it.
    if (touchedCars.length) {
      await db.query(
        "UPDATE cars SET status = 'available' WHERE id IN (?) AND status IN ('reserved', 'sold')",
        [touchedCars]
      );
    }
  }

  await db.execute(
    'DELETE FROM audit_log WHERE user_id IN (SELECT id FROM users WHERE email = ?)',
    [email]
  );
  await db.execute('DELETE FROM users WHERE email = ?', [email]);

  await db.close();

  console.log(`\n${passed} passed, ${failures.length} failed\n`);
  if (failures.length) {
    failures.forEach((failure) => {
      console.log(`  FAILED: ${failure.name}${failure.detail ? ` (${failure.detail})` : ''}`);
    });
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('\n✖ smoke test crashed:', err.message);
  process.exit(1);
});
