# KaBuyo Backend — Build Progress

**Live checklist.** This file is updated as work lands, so you can watch it tick.
Status: all phases merged into `dev`. Last shipped: `b757198` (frontend design system).

Legend: `[ ]` not started · `[~]` in progress · `[x]` done · `[!]` blocked

**Run it:** `npm install` then `npm run dev` → <http://localhost:5000>

---

## Phase 0 — Scaffold & contract ✅ DONE

- [x] Progress checklist (this file)
- [x] `package.json` + 114 npm packages installed
- [x] `.env` + `.env.example` (TiDB Cloud, TLS, gitignored)
- [x] `.gitignore` → `server/uploads/`
- [x] `database/schema/schema.sql` — 11 tables + 5 analytics views
- [x] `database/seeds/seed.sql` — 6 real cars from `cars.html`, 3 accounts, demo records
- [x] `scripts/db-reset.js` · `scripts/db-seed.js` · `scripts/smoke.js`
- [x] `backend/src/` skeleton — config, middleware, routers, error envelope
- [x] `GET /api/health` live against TiDB (111 ms round trip)
- [x] `GET /api/cars` + `/facets` + `/:id` + `/compare` — real data
- [x] Stub routes: auth, reservations, sell, inquiries, test-drives, admin
- [x] `frontend/js/core/api.js` — shared fetch wrapper
- [x] `docs/API.md` — the contract teammates code against
- [x] PRD wording updated (4 files)
- [x] **Smoke test: 25/25 passing**

## Phase 1 — Cars read API

- [x] Backend side: list, filters, facets, detail, compare — live
- [x] `cars.html` grid renders from `GET /api/cars` (`js/cars.js`); the six
      hand-written cards are gone, so a car added in the console appears here
- [x] URL filters (`?make=&bodyType=&budget=`) reach the sidebar on load
- [x] `car-details.html` reads `?carId=` and renders `GET /api/cars/:id` — headline,
      price, specs and reviews (`js/car-details.js`)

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
- [x] `car-details.html` / `compare.html` now pass `?carId=` into `reserve.html`
      (closed in Phase 8 — the detail page was still static when Phase 3 landed)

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

- [x] `scripts/check.js` — parses every shipped JS file (77 today)
- [x] `npm test` = `check` + `smoke`
- [x] GitHub Actions CI — parse check always; smoke when DB secrets exist
- [x] Postman collection — 28 requests, cookie jar handles the session
- [x] Released to `main`

## Phase 8 — Frontend design system ✅ DONE

Glassmorphism 2.0 rolled out across the whole site, plus the page-level work
that had been deferred since Phase 3. Documentation: `DESIGN.md`.

**Shared foundation**

- [x] `public/css/glass-core.css` — `--lg-*` tokens, registered properties,
      `.lg-glass` / `.lg-spotlight` / `.lg-ambient` / `.lg-orb` primitives,
      header and nav chrome
- [x] Convention: a page never forks a token. Its own look lives in
      `public/css/<page>-glass.css` as an overlay on `<page>.css`
- [x] Required `<head>` order documented and applied — `styles.css` →
      `<page>.css` → `motion.css` → `glass-core.css` → `<page>-glass.css` →
      `page-transitions.css`
- [x] `public/js/glass-interactions.js` — header condense, mobile nav,
      pointer-tracked spotlight, reveal observer

**Page transitions**

- [x] `public/css/page-transitions.css` — native cross-document View Transitions
      (`@view-transition { navigation: auto }`) with a CSS fade fallback
- [x] Inline head script adds `html.kb-vt` so CSS can feature-detect
- [x] `public/js/transitions.js` — prefetch, double-navigation guard, leaves the
      real navigation and history to the browser
- [x] `public/js/motion.js` — scroll reveals wait for the arrival transition
- [x] Nav shared elements deliberately **not** used: the pill rescaled between
      pages and bled across the header, so the navbar has no
      `view-transition-name` and simply crossfades

**Per-page work**

- [x] Landing (`landing-glassv2.css`), catalog (`cars-glass.css`), detail
      (`car-details-glass.css`), compare (`compare-glass.css`)
- [x] Sell page rebuilt as a consignment dossier — `sell-glass.css`,
      `sell-flow.js`, sticky progress rail, four step cards
- [x] Contact page rebuilt as a concierge panel — `contact-glass.css`, three
      channel cards, sticky FAQ + contact card, glass CTA
- [x] Admin surfaces and charts — `admin-glass.css`
- [x] Phosphor icons replace Material Symbols on every page; every control gets
      an icon left of its label with a contrasting colour

**Fixes that came out of the rollout**

- [x] Contrast pass: muted text raised to the four documented tiers
      (`#ffffff` → `#b6bdc4` → `#b3bac1` → `#a2aab2`), small tracked labels
      lifted to a 10.5px minimum
- [x] `car-details.html` now reads `?carId=` and renders `GET /api/cars/:id`
- [x] `compare.html` passes `?carId=` into the reserve links
- [x] Contact map: static screenshot replaced with a live Google Maps embed on
      the no-key `output=embed` endpoint (the `/maps/@…/data=…` viewer URL sends
      `X-Frame-Options: SAMEORIGIN` and cannot be framed)

---

## What is left

Every endpoint is live and wired. One page-level gap remains, and it is a
product decision rather than missing code.

| Task | Files | What to do |
|---|---|---|
| Contact inquiries form | `public/contact.html` (+ `public/js/contact.js`) | The redesigned contact page is concierge-only by design — it has no `<form>`. `POST /api/inquiries` and `KabuyoApi.inquiries.create` are live and nothing calls them. Add a form when a written-message channel is wanted, and show `error.fields` inline. |

Not gaps, by design:

- The contact page links out to Google Maps for Street View instead of embedding
  it; the interactive `output=embed` iframe is the only frameable form.
- Admin "delete" hides a car (`status = 'hidden'`). There is no hard delete.
- `docs/API.md` still documents `/api/inquiries`; the endpoint is correct, it
  just has no caller.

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
| Phase 4 | Consignment live; multipart upload + server-side commission verified |
| Phase 5 | Admin dashboard live; 8 KPIs + 5 chart feeds, review moderation proven |
| Phase 6 | Inquiries / test drives / reviews live; 112/112 smoke assertions pass |
| Phase 7 | CI green; Postman collection (28 requests) published |
| Phase 8 | `glass-core.css` tokens + per-page overlays across all pages |
| Phase 8 | Native View Transitions wired (`kb-vt`); nav shared elements removed |
| Phase 8 | Sell dossier + contact concierge rebuilt; Phosphor replaces Material Symbols |
| Phase 8 | Contrast pass to the four documented tiers; 10.5px label floor |
| Phase 8 | `car-details.html` renders `?carId=`; compare passes the id to reserve |
| Phase 8 | Contact map swapped to a live Google Maps embed + Street View link-out |
