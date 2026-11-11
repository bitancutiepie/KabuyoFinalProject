# KaBuyo Backend — Build Progress

**Live checklist.** This file is updated as work lands, so you can watch it tick.
Branch: `feat/api-reservations` · Target: `dev`

Legend: `[ ]` not started · `[~]` in progress · `[x]` done · `[!]` blocked

**Run it:** `npm install` then `npm run dev` → <http://localhost:5000>

---

## Phase 0 — Scaffold & contract ✅ DONE

- [x] Progress checklist (this file)
- [x] `package.json` + 114 npm packages installed
- [x] `.env` + `.env.example` (TiDB Cloud, TLS, gitignored)
- [x] `.gitignore` → `server/uploads/`
- [x] `db/schema.sql` — 11 tables + 5 analytics views
- [x] `db/seed.sql` — 6 real cars from `cars.html`, 3 accounts, demo records
- [x] `scripts/db-reset.js` · `scripts/db-seed.js` · `scripts/smoke.js`
- [x] `server/` skeleton — config, middleware, routers, error envelope
- [x] `GET /api/health` live against TiDB (111 ms round trip)
- [x] `GET /api/cars` + `/facets` + `/:id` + `/compare` — real data
- [x] Stub routes: auth, reservations, sell, inquiries, test-drives, admin
- [x] `public/js/api.js` — shared fetch wrapper
- [x] `docs/API.md` — the contract teammates code against
- [x] PRD wording updated (4 files)
- [x] **Smoke test: 25/25 passing**

## Phase 1 — Cars read API

- [x] Backend side: list, filters, facets, detail, compare — live
- [x] `cars.html` grid renders from `GET /api/cars` (`js/cars.js`); the six
      hand-written cards are gone, so a car added in the console appears here
- [x] URL filters (`?make=&bodyType=&budget=`) reach the sidebar on load
- [!] `car-details.html` still shows one fixed car — the grid now links with
      `?carId=`, so that page only needs to read the parameter

## Phase 2 — Auth ✅ DONE

- [x] `POST /api/auth/register` — validation, bcrypt (10 rounds), httpOnly cookie
- [x] `POST /api/auth/login` — generic failure message, timing-safe compare
- [x] `GET /api/auth/me` + `POST /api/auth/logout`
- [x] `requireAuth` / `requireRole('admin')` guards (401 vs 403 verified)
- [x] `signin.html` + `signup.html` wired to the real API (fake demo values removed)
- [x] New per-page files: `css/auth.css`, `js/signin.js`, `js/signup.js`
- [x] Nav shows signed-in state on every page (via `main.js`, no page edits)
- [x] Sign-out added to the account dropdown
- [ ] `account-required.html` redirect for guests on protected pages
- [ ] Admin redirect once `public/admin/index.html` exists (Phase 5)

## Phase 3 — Reservations ✅ DONE

- [x] 48-hour window + expiry sweeper (also voids the deposit when a hold lapses)
- [x] One-active-hold-per-car enforced by the database (verified: duplicate rejected)
- [x] `POST /api/reservations` — transaction, `SELECT … FOR UPDATE`, 2% deposit, 409 `CAR_ALREADY_HELD` / `CAR_UNAVAILABLE`
- [x] `GET /api/reservations/me` + `counts` — replaces the `localStorage` ledger
- [x] `PATCH /:id/cancel` (voids the deposit, frees the car) · `/complete` (car → sold)
- [x] `GET /:ref/receipt` — owner/admin only
- [x] `reserve.html` reads `?carId=`, posts the form, handles 409 · new `js/reserve.js`
- [x] `reservation-confirmation.html` renders from `?ref=` with a real countdown · new `js/reservation-confirmation.js`
- [x] `my-reservations.js` reads the API (815 → ~600 lines, no localStorage)
- [x] Revenue view now counts completed reservations instead of receipt rows
- [!] `car-details.html` / `compare.html` still link to `reserve.html` without
      `?carId=` — they fall back to car 1 until those pages pass the id

## Phase 4 — Sell submissions ✅ DONE

- [x] Upload middleware (JPG/PNG/WebP/PDF, 5 MB, 11 files)
- [x] 6.5% commission computed server-side
- [x] `POST /api/sell-submissions` — multipart, works signed in or out
- [x] `GET /me` + `GET /:ref` (owner or admin only)
- [x] `sell.js` really submits; the success panel shows the server's reference and payout
- [x] Rejected uploads are deleted from disk, not orphaned

## Phase 5 — Admin dashboard ✅ DONE

- [x] `/api/admin/analytics/summary` — KPIs + all five chart feeds in one call
- [x] Individual chart endpoints (sales, brands, inventory, price bands, funnel, conversion)
- [x] Inventory CRUD — add, edit, change status, hide (never hard-delete)
- [x] Reservation ledger, consignment review, inquiry inbox, test-drive schedule
- [x] Review moderation — pending → published → hidden, verified end to end
- [x] `public/admin/index.html` + `css/admin.css` + `js/admin.js` with Chart.js
- [x] Non-admins are bounced before the page renders, and the API refuses anyway

## Phase 6 — Inquiries / test drives / reviews ✅ DONE

- [x] `POST /api/inquiries` — public, field-scoped errors, 404 on an unknown car
- [x] `POST /api/test-drives` — public, rejects a date in the past
- [x] `POST /api/reviews` — published under the session's name, queued as `pending`
- [x] One review per account per car → `409 ALREADY_REVIEWED`

## Phase 7 — Hardening ✅ DONE

- [x] `scripts/check.js` — parses every shipped JS file (46 today)
- [x] `npm test` = `check` + `smoke`
- [x] GitHub Actions CI — parse check always; smoke when DB secrets exist
- [x] Postman collection — 28 requests, cookie jar handles the session
- [x] Released to `main`

---

## What is left (front end only — every endpoint is live)

The only known gaps. All three are page-local: no server or shared file needs to
change, and the API already returns everything each page needs.

| Task | Files | What to do |
|---|---|---|
| Make the detail page follow the link | `public/car-details.html`, `public/js/car-details.js` (new) | Cards now link to `car-details.html?carId=N`. Read the parameter and render `GET /api/cars/:id` — title, price, specs, gallery, and the reviews list from `GET /api/cars/:id/reviews`. |
| Reserve links should pass the car | `public/compare.html` | `reserve.html?carId=N`. The reserve page already renders whatever car the id points at; without it, it falls back to car 1. |
| Wire the remaining forms | `public/contact.html`, `public/test-drive.html` | `POST /api/inquiries` and `POST /api/test-drives` are live and accept the field names already in the markup. Show `error.fields` inline. |

Rule of thumb: if a page needs a new field in a response, ask first — the
contract in `docs/API.md` changes before the code does.

---

## Verified against the live database

| Check | Result |
|---|---|
| TiDB connection (TLS, Singapore) | ✅ 111 ms |
| Schema + seed applied | ✅ 11 tables, 5 views, 6 cars, 3 users |
| Duplicate active hold on the same car | ✅ rejected by `uq_reservations_active_car` |
| Analytics views return data | ✅ funnel / sales-by-month / top-brands / price-bands |
| Register → cookie → `/me` round trip | ✅ 7-day httpOnly cookie, verified in a real session |
| Anonymous / buyer / admin on `/api/admin/*` | ✅ 401 / 403 / 501 |
| Duplicate email, case-insensitive | ✅ 409 with `error.fields.email` |
| Login failure leaks nothing | ✅ same generic 401 for wrong password and unknown email |
| Site served from the same origin | ✅ 200 on all pages |
| Place a hold → 201, deposit ₱14,400, 48h window | ✅ verified in a live browser session |
| Second hold on the same car | ✅ 409 `CAR_ALREADY_HELD` |
| Cancel → car back to `available`, deposit voided | ✅ verified |
| Complete → car `sold`, hold `completed` | ✅ verified, then reverted |
| Consignment submit (multipart + photo) | ✅ 201, commission ₱81,250 on ₱1.25M |
| Review moderation round trip | ✅ pending → published (public count +1) → hidden (back) |
| Admin dashboard summary | ✅ 8 KPIs + 5 chart feeds, live data |
| Smoke test | ✅ 112 passed, 0 failed |

## Log

| Time | Event |
|---|---|
| start | Branch `feat/api-scaffold` created from `dev` (844d828) |
| +15m | TiDB Cloud Starter verified reachable from this machine |
| +45m | Schema + seed applied; unique-hold constraint proven |
| +75m | Server boots, 25/25 smoke assertions pass, `docs/API.md` published |
| Phase 2 | Auth live; 42/42 smoke assertions pass |
| Phase 3 | Reservations live; 66/66 smoke assertions pass |
