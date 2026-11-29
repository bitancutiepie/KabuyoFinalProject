# KaBuyo API — contract

Everything the front end needs to talk to the backend. Written before the
features land so you can build against it instead of waiting.

**Read this line first:** `npm run db:reset` (owner only) **destroys all data
in the shared database**. You never need it. If you need demo rows, ask Joshua.

---

## 1. Running it

```powershell
npm install          # once
npm run dev          # http://localhost:5000
```

The server serves the API **and** the site, so open `http://localhost:5000/cars.html`
— same origin, cookies work, no CORS to think about.

| Command | Who | What it does |
|---|---|---|
| `npm run dev` | everyone | Server with auto-reload |
| `npm run start` | everyone | Server, no reload |
| `npm run check` | everyone | Parses every JavaScript file (no database needed) |
| `npm test` | everyone | `check` + `smoke` |
| `npm run smoke` | everyone | 112 assertions against the live DB |
| `npm run db:seed` | everyone | Adds demo rows **only if the DB is empty** |
| `npm run db:views` | owner | Replaces the analytics views without touching data |
| `npm run db:reset` | **owner only** | Drops and rebuilds the database |

Check it is alive: <http://localhost:5000/api/health>

**Postman:** import `docs/Kabuyo.postman_collection.json` (28 requests, every
endpoint). Run **Auth → Sign in (buyer)** first — Postman keeps the httpOnly
cookie in its jar and reuses it, so the rest of the collection just works.

```json
{ "ok": true, "data": { "status": "ok", "database": { "reachable": true, "latencyMs": 42 } } }
```

---

## 2. Conventions

**Success**

```json
{ "ok": true, "data": { … } }
```

**Failure**

```json
{ "ok": false, "error": { "code": "BAD_REQUEST", "message": "…", "fields": { "email": "Already registered" } } }
```

`fields` appears on validation failures so a form can highlight the exact input.

**Status codes**

| Code | Meaning |
|---|---|
| 200 | OK |
| 201 | Created |
| 400 | Bad request / validation failed |
| 401 | Not signed in |
| 403 | Signed in, wrong role |
| 404 | Not found |
| 409 | Conflict — car already held, duplicate email |
| 413 | File too large |
| 429 | Rate limited |
| 501 | **Not built yet** — the phase has not landed |

**Sessions.** Login sets an `httpOnly` cookie. You never touch a token in JS —
just call the API from the same origin and the browser attaches it.

**Every request carries `X-Requested-With: fetch`.** `frontend/js/core/api.js` already
does this. If you hand-roll a `fetch`, include it.

---

## 3. Use the wrapper, not raw fetch

```html
<script src="js/api.js"></script>
```

```js
const { items, total } = await KabuyoApi.cars.list({ brand: 'Toyota' });
```

| What you get | Why |
|---|---|
| Cookies sent automatically | no token juggling |
| `KabuyoApiError` with `.code`, `.status`, `.fields` | forms can highlight fields |
| `KabuyoApi.showFieldErrors(form, err)` | paints messages into `[data-error="email"]` |
| `KabuyoApi.formatPeso(720000)` | `₱720,000` |

Rule for the team: **no bare `fetch('/api/…')` in page scripts.** One wrapper
means one thing to review and one place to fix.

---

## 4. Endpoint status

| Endpoint | Status |
|---|---|
| `GET /api/health` | ✅ live |
| `GET /api/cars` | ✅ live |
| `GET /api/cars/facets` | ✅ live |
| `GET /api/cars/:id` | ✅ live |
| `GET /api/cars/compare?ids=` | ✅ live |
| `GET /api/cars/:id/reviews` | ✅ live |
| `GET /api/auth/me` | ✅ live |
| `POST /api/auth/logout` | ✅ live |
| `POST /api/auth/register` · `POST /api/auth/login` | ✅ live |
| `POST /api/reservations` · `GET /api/reservations/me` · `PATCH /:id/cancel` · `PATCH /:id/complete` | ✅ live |
| `POST /api/sell-submissions` · `GET /api/sell-submissions/me` | ✅ live |
| `/api/admin/*` (inventory, review queue, analytics) | ✅ live |
| `POST /api/inquiries` · `POST /api/test-drives` · `POST /api/reviews` | ✅ live |

Every endpoint listed above is live. `501 NOT_IMPLEMENTED` is still in the
codebase for future work, but no route returns it today.

---

## 5. Cars — live

### `GET /api/cars`

| Param | Values | Example |
|---|---|---|
| `brand` | exact brand | `Toyota` |
| `body` | `sedan` `suv` `hatchback` `pickup` `mpv` `van` `coupe` `wagon` — or the label `MPV / AUV` | `mpv` |
| `fuel` | `gasoline` `diesel` `hybrid` `electric` | `diesel` |
| `transmission` | `automatic` `manual` — or `AT` / `MT` | `automatic` |
| `assurance` | `160-point` `clean-title` — or the full label | `160-point` |
| `minPrice` · `maxPrice` | integers, pesos | `500000` |
| `yearFrom` · `yearTo` | integers | `2015` |
| `q` | free text, case-insensitive over brand/model/variant/hub | `fortuner` |
| `sort` | `newest` `price-asc` `price-desc` `year-desc` `year-asc` `mileage-asc` | `price-asc` |
| `page` · `limit` | `limit` default 12, max 60 | `1` · `12` |

Filters are forgiving: labels and enum values both work, and an unknown value
is ignored rather than erroring.

```js
// frontend/js/pages/cars.js
const { items, total, totalPages } = await KabuyoApi.cars.list({
  brand: state.brand, body: state.body, maxPrice: state.maxPrice, sort: 'price-asc',
});
```

Each item:

```json
{
  "id": 4,
  "stockNo": "KBY-2023-0004",
  "brand": "Toyota",
  "model": "Fortuner",
  "variant": "2.8 GR-S",
  "title": "2023 Fortuner 2.8 GR-S",
  "year": 2023,
  "price": 2390000,
  "priceLabel": "₱2,390,000",
  "monthlyEstimate": 50339,
  "mileageKm": 14210,
  "mileageLabel": "14,210 KM",
  "transmission": "automatic",
  "transmissionLabel": "AT",
  "fuel": "diesel",
  "fuelLabel": "DIESEL",
  "bodyType": "suv",
  "bodyLabel": "SUV",
  "assurance": "160-point",
  "assuranceLabel": "160-Point Certified",
  "status": "reserved",
  "statusLabel": "Reserved",
  "badgeText": "RESERVED · 34H LEFT",
  "cityHub": "NCR Vault · Alabang",
  "primaryImage": "assets/cars/car_2023_Toyota_Fortuner_2_8_GR_S_.png",
  "description": "…",
  "hold": { "expiresAt": "2026-11-13T06:12:00.000Z", "hoursLeft": 34 }
}
```

`hold` is `null` for an available car. Show the countdown from
`hold.expiresAt` — never compute expiry yourself; the server owns it.

Response wrapper:

```json
{ "ok": true, "data": { "items": [], "page": 1, "limit": 12, "total": 6, "totalPages": 1 } }
```

`monthlyEstimate` = 20% down, 48 months, 12% p.a. Documented so it is explainable.

### `GET /api/cars/facets`

The sidebar counts. `total` and `available` are global, so the badges never
show a number the results page contradicts.

```json
{
  "total": 6, "available": 5,
  "brands":       [{ "value": "Toyota", "label": "Toyota", "count": 3 }],
  "bodyTypes":    [{ "value": "mpv", "label": "MPV / AUV", "count": 2 }],
  "fuels":        [{ "value": "diesel", "label": "DIESEL", "count": 5 }],
  "transmissions":[{ "value": "automatic", "label": "AT", "count": 4 }],
  "assurances":   [{ "value": "160-point", "label": "160-Point Certified", "count": 4 }],
  "priceBands":   [{ "value": "500k - 1M", "label": "500k - 1M", "count": 3 }],
  "years":        { "min": 2014, "max": 2023 }
}
```

### `GET /api/cars/:id`

The list item **plus** `images[]` and `reviews: { count, averageRating }`.

### `GET /api/cars/compare?ids=1,6`

```json
{ "ok": true, "data": { "items": [ … ], "missing": [] } }
```

Max 4 ids. Order is preserved.

### `GET /api/cars/:id/reviews`

```json
{ "items": [{ "id": 1, "authorName": "Demo Buyer", "rating": 5, "body": "…", "createdAt": "…" }] }
```

---

## 6. Auth

### `GET /api/auth/me` — live

```json
{ "ok": true, "data": { "user": { "id": 2, "fullName": "Demo Buyer", "email": "buyer@kabuyo.ph", "role": "buyer" } } }
```

Signed out → `{ "user": null }`. Use this for the nav state.

### `POST /api/auth/register`

```json
{ "fullName": "Juan Dela Cruz", "email": "juan@example.com", "phone": "+63 917 123 4567", "password": "secret123" }
```

Sets the cookie and returns `201 { user }`. Rules: name 2–120 chars, valid
email (stored lowercase), password 8–72 chars. Duplicate email → `409` with
`error.fields.email`.

### `POST /api/auth/login`

```json
{ "email": "buyer@kabuyo.ph", "password": "Buyer123!" }
```

Wrong credentials → `401` with a deliberately generic message ("Invalid email
or password."), so the endpoint cannot be used to discover which emails exist.
Same message whether the email is unknown or the password is wrong.

### `POST /api/auth/logout` — live

Clears the cookie. Always `200`.

Seeded accounts:

| Email | Password | Role |
|---|---|---|
| `admin@kabuyo.ph` | `Admin123!` | admin |
| `buyer@kabuyo.ph` | `Buyer123!` | buyer |
| `maria@example.com` | `Buyer123!` | buyer |

---

## 7. Reservations — **live**

A hold is placed inside one transaction: the car row is locked, any hold that
has already run out is retired, and the unique index
`uq_reservations_active_car` makes a second simultaneous hold impossible.

### `POST /api/reservations` (auth required)

```json
{
  "carId": 1,
  "buyerName": "Juan Dela Cruz",
  "buyerEmail": "juan@example.com",
  "buyerPhone": "+63 917 123 4567",
  "contactMethod": "phone",
  "notes": "Weekend viewing please"
}
```

`carId` is the only required field — buyer details default to the signed-in
account, so a form only sends what it wants to override. `contactMethod`:
`phone` | `whatsapp` | `email`, matching the radio group on `reserve.html`.
`notes` is capped at 250 characters.

The deposit is **2% of the list price**, computed on the server, and is written
as a `simulated_paid` row in `transactions`. The car flips to `reserved` and
`expires_at` becomes `NOW() + 48 hours`.

Response `201`:

```json
{
  "reservation": {
    "id": 8,
    "ref": "KB-RES-379106",
    "status": "active",
    "car": { "id": 1, "title": "2021 Sportivo X 2.5 Ddi", "price": 720000, "priceLabel": "₱720,000", "image": "…", "status": "reserved" },
    "buyer": { "name": "…", "email": "…", "phone": "…", "contactMethod": "phone", "notes": null },
    "deposit": 14400,
    "depositLabel": "₱14,400",
    "balance": 705600,
    "balanceLabel": "₱705,600",
    "createdAt": "2026-11-11T12:18:58.000Z",
    "expiresAt": "2026-11-13T12:18:58.000Z",
    "closedAt": null,
    "hoursLeft": 48
  }
}
```

**`409 CAR_ALREADY_HELD`** when someone else holds the car. That is the state
your reserve form must handle:

```js
try {
  const { reservation } = await KabuyoApi.reservations.create(payload);
  location.href = `reservation-confirmation.html?ref=${reservation.ref}`;
} catch (err) {
  if (err.code === 'CAR_ALREADY_HELD') showHeldBanner(err.message);
  else KabuyoApi.showFieldErrors(form, err);
}
```

Other failures: `409 CAR_UNAVAILABLE` (sold or hidden), `404 NOT_FOUND`
(unknown car), `400` with `error.fields` for a bad phone or name.

### `GET /api/reservations/me` (auth required)

Replaces the `localStorage` ledger on `my-reservations.html`. Returns
`{ items: [...], counts: { active, completed, cancelled, expired } }`, newest
first. Each item has the same shape `POST` returns.

### `PATCH /api/reservations/:id/cancel` · `/complete`

No body. Returns `{ reservation }` with the new status.

- **cancel** → `cancelled`, the deposit row is voided, the car returns to
  `available`.
- **complete** → `completed`, the car becomes `sold`.
- Both answer `409 RESERVATION_CLOSED` if the hold is no longer active, and
  `404 NOT_FOUND` if it belongs to another account (the same answer as "does
  not exist", so a reference cannot be probed).

### `GET /api/reservations/:ref/receipt` (auth required)

For `reservation-confirmation.html`. The reservation plus `payment`
(`receiptNo`, `amount`, `status`, `paidAt`). Only the owner or an admin can read
it.

---

## 8. Consignment — **live**

### `POST /api/sell-submissions` — **multipart**, works signed in or out

Send a `FormData`. Field names mirror `sell.html`:

| FormData key | Notes |
|---|---|
| `brand` · `model` · `year` · `price` | required |
| `brandOther` · `modelOther` · `transmissionOther` · `fuelOther` | when "Other" is chosen |
| `mileage` · `transmission` · `fuel` · `condition` · `accident` · `owners` · `records` · `issues` | as entered |
| `sellerName` · `sellerContact` · `sellerEmail` · `consent` | required, `consent=1` |
| `photos` | up to 10 images — JPG/PNG/WebP, 5 MB each |
| `documents` | optional OR/CR PDF |

```js
const fd = new FormData(sellForm);
photos.forEach((file) => fd.append('photos', file));
await KabuyoApi.sell.submit(fd);
```

Response `201`:

```json
{
  "refNo": "KBY-S-4XQ8PM",
  "askingPrice": 550000,
  "commissionRate": 0.065,
  "commissionAmount": 35750,
  "netPayout": 514250
}
```

The 6.5% is computed **server-side**. Your preview can show the same number,
but always render what comes back.

### `GET /api/sell-submissions/me` (auth required)

Your submissions with status: `pending` `inspection` `verified` `rejected` `listed`.

---

## 9. Inquiries, test drives, reviews — **live**

```json
// POST /api/inquiries
{ "carId": 2, "name": "…", "email": "…", "phone": "…", "subject": "…", "message": "…", "type": "general" }

// POST /api/test-drives
{ "carId": 5, "name": "…", "email": "…", "phone": "…", "preferredDate": "2026-11-20", "preferredTime": "afternoon", "location": "NCR Vault · Makati", "notes": "…" }

// POST /api/reviews  (auth required)
{ "carId": 1, "rating": 5, "body": "…" }
```

All three return `201` with a reference (`KB-INQ-…`, `KB-TD-…`).

- Inquiries and test drives work signed out; the account is attached when there
  is one. `message` is 10–2000 characters. A test drive date in the past → `400`.
- Reviews publish under the signed-in account's name whatever the client sends,
  land as `pending`, and stay invisible on `GET /api/cars/:id/reviews` until an
  admin publishes them. One review per account per car → `409 ALREADY_REVIEWED`.

---

## 10. Admin — **live**

All of `/api/admin/*` requires `role = admin`; anything else gets `401`/`403`.
The dashboard is `frontend/admin/index.html`.

| Endpoint | Feeds |
|---|---|
| `GET /api/admin/analytics/summary` | **everything below, in one call** |
| `GET /api/admin/analytics/sales-over-time` | revenue line chart |
| `GET /api/admin/analytics/top-brands` | brand bar chart |
| `GET /api/admin/analytics/funnel` · `/conversion` | funnel + sell-through |
| `GET /api/admin/analytics/inventory` | inventory doughnut |
| `GET /api/admin/analytics/price-bands` | price band chart |

Management:

| Endpoint | Does |
|---|---|
| `GET /api/admin/cars?status=&brand=&q=` | inventory list |
| `POST /api/admin/cars` | add a vehicle |
| `PATCH /api/admin/cars/:id` | edit (stock numbers are permanent) |
| `PATCH /api/admin/cars/:id/status` | `available` · `reserved` · `sold` · `hidden` |
| `DELETE /api/admin/cars/:id` | **hides** the listing, keeps its history |
| `GET /api/admin/reservations?status=` | hold ledger |
| `PATCH /api/admin/reservations/:id` | `completed` (car sold) · `cancelled` (car freed) |
| `POST /api/admin/reservations/:id/simulate-expiry` | fast-forward active hold to expire in 10 seconds (demo) |
| `POST /api/admin/reservations/sweep` | run expiry sweeper immediately, freeing expired holds |
| `POST /api/admin/demo/reset` | restore starter demo seed data |
| `GET/PATCH /api/admin/sell-submissions` | consignment queue + `adminNotes` |
| `GET/PATCH /api/admin/inquiries` · `/test-drives` | inbox |
| `GET/PATCH /api/admin/reviews` | moderation: `pending` · `published` · `hidden` |

---

## 11. Error codes you must handle

| `error.code` | Where | What to show |
|---|---|---|
| `BAD_REQUEST` | anything with `fields` | inline per-field messages |
| `UNAUTHORIZED` | auth routes | redirect to `signin.html` |
| `FORBIDDEN` | admin | "Admins only" |
| `CAR_ALREADY_HELD` | reserve | "Someone holds this car" banner |
| `DUPLICATE` | signup | "Email already registered" |
| `FILE_TOO_LARGE` | sell | per-file error |
| `NOT_IMPLEMENTED` | phase stubs | "Coming soon" — do not block the UI |
| `RATE_LIMITED` | login | "Too many attempts" |

---

## 12. Rules for teammates

- Touch **your page** plus **its own** `.js` / `.css`. Never `server/**`,
  `database/**`, `package.json`, `frontend/js/core/api.js`, `frontend/css/base/styles.css`,
  `frontend/js/components/main.js`, `docs/**`.
- Need a new endpoint or a field? Ask Joshua — do not invent one.
- If a response shape here is wrong for your page, say so. The contract changes
  before your code, never after.
- Branch off `dev`, one feature per branch, PR into `dev`.

---

## 13. Not implemented (by design)

These appear in the PRD as future work and are **out of scope** for this build.
There is no endpoint, no table, and no UI affordance for them, so do not add a
button or a nav link that implies they exist.

| Feature | Status | What to do instead |
|---|---|---|
| 360° interior/exterior viewer | not built | Use the gallery photos from `cars.image` / `car_images`. |
| Facebook / Instagram inventory sync | not built | Inventory is edited in the admin dashboard only. The contact page links to Facebook; that is a link, not a sync. |
| Online bidding / auctions | not built | Buyers reserve at a fixed listed price via `POST /api/reservations`. No bid flow exists. |

If a stakeholder asks for one of these, treat it as a new feature request and
open an issue — do not stub it behind `NOT_IMPLEMENTED`.
