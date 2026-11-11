# KaBuyo Backend — Build Progress

**Live checklist.** This file is updated as work lands, so you can watch it tick.
Branch: `feat/api-scaffold` · Target: `dev`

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
- [ ] `cars.js` renders from the API instead of 6 hardcoded cards
- [ ] Filter badges fed by `/api/cars/facets`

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

## Phase 3 — Reservations
- [x] 48-hour window + expiry sweeper written
- [x] One-active-hold-per-car enforced by the database (verified: duplicate rejected)
- [ ] `POST /api/reservations` handler
- [ ] `reserve.html` posts to the API
- [ ] `my-reservations.js` reads `/api/reservations/me`

## Phase 4 — Sell submissions
- [x] Upload middleware (JPG/PNG/WebP/PDF, 5 MB, 11 files)
- [x] 6.5% commission computed server-side
- [ ] `POST /api/sell-submissions` handler
- [ ] `sell.js` real submit

## Phase 5 — Admin dashboard (owner)
- [ ] KPI cards + Chart.js charts on the 5 analytics views

## Phase 6 — Inquiries / test drives / reviews
- [x] `GET /api/cars/:id/reviews` live
- [ ] `POST /api/inquiries` · `POST /api/test-drives` · `POST /api/reviews`

## Phase 7 — Hardening
- [ ] Postman collection, CI workflow, release to `main`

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
| Smoke test | ✅ 42 passed, 0 failed |

## Log

| Time | Event |
|---|---|
| start | Branch `feat/api-scaffold` created from `dev` (844d828) |
| +15m | TiDB Cloud Starter verified reachable from this machine |
| +45m | Schema + seed applied; unique-hold constraint proven |
| +75m | Server boots, 25/25 smoke assertions pass, `docs/API.md` published |
