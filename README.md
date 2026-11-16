<!-- prettier-ignore -->
<div align="center">

<img src="./public/assets/logo.png" alt="KaBuyo Logo" height="72" />

# KaBuyo

**An automotive marketplace where people browse, compare, reserve and consign cars — and where staff run the whole showroom from one analytics dashboard.**

[![CI](https://img.shields.io/github/actions/workflow/status/bitancutiepie/KabuyoFinalProject/ci.yml?branch=dev&label=CI&style=flat-square)](https://github.com/bitancutiepie/KabuyoFinalProject/actions)
![Node.js](https://img.shields.io/badge/Node.js-%3E%3D20-3c873a?style=flat-square&logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-000000?style=flat-square&logo=express&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8%20%2F%20TiDB-4479a1?style=flat-square&logo=mysql&logoColor=white)
![No build step](https://img.shields.io/badge/build-none-lightgrey?style=flat-square)

[Overview](#overview) • [Screenshots](#screenshots) • [Features](#features) • [Getting started](#getting-started) • [Configuration](#configuration) • [Scripts](#scripts) • [Project structure](#project-structure) • [Design system](#design-system) • [Team](#team) • [Troubleshooting](#troubleshooting)

</div>

KaBuyo is a full-stack marketplace for used cars in Batangas, Philippines. Buyers get a catalog with filters and a comparison matrix, a 48-hour reservation hold backed by a deposit, test-drive booking, loans and a consignment flow for selling a car. Staff get inventory CRUD, a reservation ledger, review moderation, consignment review and an analytics dashboard fed by database views.

The frontend is plain HTML, CSS and classic JavaScript — no bundler, no framework, no transpile step. The Express server serves both the JSON API and the site from one origin, so cookies and relative `/api` calls just work.

> [!NOTE]
> This project was built for the WebDev final project on the **Business Analytics** track, with system-management elements for inventory and reservations. The full requirements live in [`docs/CARabao_ WebDev Final Proj.md`](docs/CARabao_%20WebDev%20Final%20Proj.md).

## Overview

There is one process. `server/server.js` pings the database, starts Express, and then starts the reservation-expiry sweeper. That same Express app is what serves `public/` — there is no separate frontend server.

```text
browser ──► Express (server/app.js)
             ├── /api/*      routes → models → mysql2 pool
             ├── /uploads/*  uploaded consignment photos and documents
             └── /*          static files from public/
```

A request travels `server/routes/` → `server/models/` → `server/config/db.js`. Responses always use one envelope:

```jsonc
{ "ok": true,  "data": { /* … */ } }
{ "ok": false, "error": { "code": "VALIDATION_FAILED", "message": "…", "fields": { "email": "…" } } }
```

Auth is a JWT stored in an httpOnly `kabuyo_token` cookie — not a Bearer header — so every page is same-origin by design and `public/js/api.js` never has to attach a token.

## Screenshots

| Landing Page | Vehicle Catalog |
|:---:|:---:|
| [![Landing Page](docs/screenshots/landing.png)](docs/screenshots/landing.png) | [![Vehicle Catalog](docs/screenshots/catalog.png)](docs/screenshots/catalog.png) |
| *Hero showcase with quick filters, 48-hour hold badge & regional dealership spotlight* | *Certified vehicle listings with faceted filters, budget range slider & comparison drawer* |

| Side-by-Side Comparison | Vehicle Details |
|:---:|:---:|
| [![Comparison Matrix](docs/screenshots/compare.png)](docs/screenshots/compare.png) | [![Vehicle Details](docs/screenshots/details.png)](docs/screenshots/details.png) |
| *Parallel audit matrix comparing valuations, specifications & reservation status* | *Multi-angle inspection gallery, cash guarantee & 48-hour deposit reservation* |

| Seller Consignment Dossier | Admin Analytics Dashboard |
|:---:|:---:|
| [![Consignment Flow](docs/screenshots/sell.png)](docs/screenshots/sell.png) | [![Admin Analytics](docs/screenshots/admin-dashboard.png)](docs/screenshots/admin-dashboard.png) |
| *Step-by-step vehicle consignment workflow with photo angle guidance & audit log* | *Live showroom telemetry: KPI counters, pending action queues & SQL-fed Chart.js trends* |

## Features

**Marketplace**

- Catalog with make, body type, budget, transmission and fuel filters, plus facets read from the same endpoint.
- Vehicle detail pages rendered from `GET /api/cars/:id`, including inspection points and reviews.
- Side-by-side comparison matrix that carries the selected car into the reservation flow.

**Reservations and bookings**

- 48-hour hold with a 2% deposit, created in a transaction with `SELECT … FOR UPDATE` so two buyers can never hold the same car — the database enforces it too.
- One daily sweeper expires lapsed holds and voids their deposits; nothing else is allowed to decide what has expired.
- Test-drive booking and reviews, both public endpoints requiring a session only for reviews.

**Consignment**

- Multi-step sell form with ten guided photo angles and a live submission dossier.
- Server-side 6.5% commission, multipart uploads validated by type and size, and orphaned files cleaned up on rejection.

**Admin**

- Analytics dashboard: KPIs plus sales, brands, inventory, price bands, funnel and conversion feeds, all from SQL views.
- Inventory CRUD where "delete" hides a car (`status = 'hidden'`) instead of destroying the row.
- Reservation ledger, consignment review, inquiry inbox, review moderation.

**Interface**

- A shared glassmorphism design system with per-page overlay stylesheets and cinematic cross-document page transitions that respect `prefers-reduced-motion`.
- Phosphor icons throughout, monochrome palette, contrast-checked text tiers. See [`DESIGN.md`](DESIGN.md).

## Getting started

You need **Node.js 20 or newer**, npm, and a reachable MySQL 8 or TiDB database.

```bash
git clone https://github.com/bitancutiepie/KabuyoFinalProject.git
cd KabuyoFinalProject
npm install
```

Then create the environment file and start the app:

```bash
cp .env.example .env     # PowerShell: Copy-Item .env.example .env
# edit .env with your database credentials and a JWT_SECRET of 32+ characters
npm run db:seed          # creates the demo rows — only inserts when `cars` is empty
npm run dev
```

Open **<http://localhost:5000/index.html>**.

> [!IMPORTANT]
> Always open the site through Express, not VS Code Live Server or a `file://` path. `public/js/api.js` calls a relative `/api`, and sessions rely on same-origin cookies — both break under any other server.

> [!TIP]
> The port comes from `PORT` in `.env`. The code default is `5000` while `.env.example` uses `4000`, so read the boot log rather than assuming. A second `npm run dev` on the same port fails with `EADDRINUSE`.

### Demo accounts

| Role | Email | Password |
|---|---|---|
| Admin | `admin@kabuyo.ph` | `Admin123!` |
| Buyer | `buyer@kabuyo.ph` | `Buyer123!` |

The admin dashboard is at `/admin/index.html`.

### Verifying a change

```bash
npm run check    # node --check on every shipped JS file — no database needed
npm run smoke    # boots the app on an ephemeral port and exercises the API
npm test         # runs both
```

`check` is the minimum bar and runs in CI on every push. `smoke` needs a seeded, reachable database: it writes and cleans up its own rows and will fail against arbitrary data, so point it at a scratch database rather than the shared one.

## Configuration

`.env` lives at the repository root and is required — boot fails fast and lists every missing value.

| Variable | Required | Purpose |
|---|---|---|
| `DB_HOST`, `DB_USER`, `DB_NAME` | Yes | Database connection |
| `JWT_SECRET` | Yes | Signs session cookies; must be 32+ characters |
| `DB_PASSWORD`, `DB_PORT` | No | Database credentials and port |
| `DB_SSL`, `DB_SSL_VERIFY` | No | TLS for TiDB Cloud |
| `PORT` | No | HTTP port |
| `COOKIE_NAME` | No | Session cookie name (default `kabuyo_token`) |
| `RESERVATION_HOURS` | No | Hold window (default 48) |
| `DEPOSIT_RATE` | No | Deposit as a fraction (default `0.02`) |
| `COMMISSION_RATE` | No | Commission as a fraction (default `0.065`) |

Business numbers belong in `src/shared/infrastructure/config/env.js`, never hardcoded in a route or a page.

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Start the API and site with nodemon on `PORT` |
| `npm start` | Same, without the file watcher |
| `npm run check` | Parse-check every shipped JS file |
| `npm run smoke` | End-to-end API test against a real database |
| `npm test` | `check` then `smoke` |
| `npm run db:seed` | Insert demo data (safe: only runs when `cars` is empty) |
| `npm run db:seed:demo` | Alias of `db:seed`, kept for demo runs |
| `npm run db:views` | Recreate the analytics views only |
| `npm run db:reset` | **Owner only.** Drops and rebuilds the database |

## Project structure

```text
KabuyoFinalProject/
├── server/
│   ├── app.js              # Express app (exported so the smoke suite can import it)
│   ├── server.js           # DB ping → listen → expiry sweeper
│   ├── config/             # env parsing, business numbers, mysql2 pool
│   ├── middleware/         # auth guards, error envelope, validation
│   ├── models/             # SQL queries
│   ├── routes/             # cars, auth, reservations, sell, inquiries, reviews, test drives, admin
│   └── uploads/            # consignment files (gitignored)
├── db/
│   ├── schema.sql          # 11 tables + 5 analytics views
│   └── seed.sql            # 6 demo cars, 3 accounts, sample records
├── scripts/                # check, smoke, seed, reset, views, CI helpers
├── public/
│   ├── *.html              # 17 pages, one per screen
│   ├── admin/              # analytics dashboard
│   ├── css/                # styles.css, glass-core.css, per-page and per-page glass files
│   ├── js/                 # api.js wrapper, per-page scripts, transitions, motion
│   └── assets/             # vehicle photography, logos, backgrounds
├── docs/
│   ├── screenshots/        # UI screenshots of the live application
│   ├── API.md              # REST contract
│   ├── TEAM.md             # ownership and Git workflow
│   ├── SETUP.md            # Git helper setup
│   └── DEMO.md             # presentation runbook
├── DESIGN.md               # glassmorphism 2.0 reference
└── AGENTS.md               # project rules for humans and AI assistants
```

Two frontend conventions matter more than they look:

- **Forms and pages never call `fetch('/api/…')` directly.** They call `KabuyoApi.*` from `public/js/api.js` so error handling and the response envelope stay in one place.
- **Page styling goes in its own file.** Each page loads `styles.css`, then `css/<page>.css`, then its glass overlay, then `page-transitions.css`. The shared `styles.css` and `main.js` stay stable.

## Design system

The interface uses a glass language built on layered surfaces: a shared ambient light field, a glass tint, a gradient edge ring, a directional bevel and a blur that adapts to the content behind it.

| File | Role |
|---|---|
| `public/css/glass-core.css` | Tokens and primitives shared by every page |
| `public/css/<page>-glass.css` | Per-page overlay: layout re-grouping and local overrides only |
| `public/css/page-transitions.css` | Native cross-document View Transitions plus a CSS fallback |
| `public/js/transitions.js` | Transition orchestration, link prefetch, double-navigation guard |
| `public/js/motion.js` | Scroll reveals, gated on transition arrival |
| `DESIGN.md` | Portable reference: tokens, recipes, fallbacks, checklist |\n\n## Screenshots\n\nDrop captures into `docs/screenshots/` (suggested names below). They are referenced, not bundled, so the README renders once the files exist.\n\n| File | Page |\n|---|---|\n| `docs/screenshots/landing.png` | Landing page with the ambient field |\n| `docs/screenshots/cars.png` | Catalog with filters and comparison drawer |\n| `docs/screenshots/car-details.png` | Vehicle detail showroom |\n| `docs/screenshots/compare.png` | Comparison matrix |\n| `docs/screenshots/sell.png` | Consignment dossier |\n| `docs/screenshots/contact.png` | Concierge contact page with the map |\n| `docs/screenshots/admin.png` | Admin analytics dashboard |\n\n```markdown\n![Landing](docs/screenshots/landing.png)\n```","oldString">
| `DESIGN.md` | Portable reference: tokens, recipes, fallbacks, checklist |","path":"D:\\KabuyoFinalProject\\README.md

> [!TIP]
> To build a new screen, start from `glass-core.css` primitives and add one `<page>-glass.css` overlay. Never fork the shared tokens into a page file — that is how the pages drifted apart before the redesign.

## Documentation

| Document | Contents |
|---|---|
| [`DESIGN.md`](DESIGN.md) | Glassmorphism 2.0: tokens, recipes, motion, accessibility |
| [`docs/API.md`](docs/API.md) | The endpoint contract — update it before changing a request or response |
| [`docs/TEAM.md`](docs/TEAM.md) | Who owns which files, and the branch rules |
| [`docs/SETUP.md`](docs/SETUP.md) | One-time setup for the `/git` helper |
| [`docs/DEMO.md`](docs/DEMO.md) | Presentation mode and demo data |
| [`BACKEND_PROGRESS.md`](BACKEND_PROGRESS.md) | Build log and known gaps |
| [`AGENTS.md`](AGENTS.md) | Working rules, architecture notes, run and verify steps |

## Team

Built by the **KaBuyo team** for the WebDev Final Project (Business Analytics track).

| Contributor | Role & Stack | Focus Areas | GitHub Profile |
|:---:|:---:|---|:---:|
| <a href="https://github.com/bitancutiepie"><img src="https://github.com/bitancutiepie.png?size=96" width="48" height="48" alt="Joshua" style="border-radius: 50%;" /><br><b>Joshua</b></a> | ![Main Developer](https://img.shields.io/badge/Main%20Developer-000000?style=flat-square)<br>![HTML5](https://img.shields.io/badge/-HTML5-E34F26?style=flat-square&logo=html5&logoColor=white) ![CSS3](https://img.shields.io/badge/-CSS3-1572B6?style=flat-square&logo=css3&logoColor=white) ![JS](https://img.shields.io/badge/-JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black) | System architecture, server core, session-cookie auth, admin dashboard, code reviews & release management | [![@bitancutiepie](https://img.shields.io/badge/bitancutiepie-181717?style=flat-square&logo=github&logoColor=white)](https://github.com/bitancutiepie) |
| <a href="https://github.com/adrianbalbuena26"><img src="https://github.com/adrianbalbuena26.png?size=96" width="48" height="48" alt="Adrian" style="border-radius: 50%;" /><br><b>Adrian</b></a> | ![Designer](https://img.shields.io/badge/Designer-24292e?style=flat-square)<br>![Figma](https://img.shields.io/badge/-Figma-F24E1E?style=flat-square&logo=figma&logoColor=white) | Figma UI/UX design, wireframes, high-fidelity prototypes, component specs & visual assets | [![@adrianbalbuena26](https://img.shields.io/badge/adrianbalbuena26-181717?style=flat-square&logo=github&logoColor=white)](https://github.com/adrianbalbuena26) |
| <a href="https://github.com/Cejp16"><img src="https://github.com/Cejp16.png?size=96" width="48" height="48" alt="Cejei" style="border-radius: 50%;" /><br><b>Cejei</b></a> | ![Developer](https://img.shields.io/badge/Developer-333333?style=flat-square)<br>![HTML5](https://img.shields.io/badge/-HTML5-E34F26?style=flat-square&logo=html5&logoColor=white) ![CSS3](https://img.shields.io/badge/-CSS3-1572B6?style=flat-square&logo=css3&logoColor=white) ![JS](https://img.shields.io/badge/-JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black) | Feature development, catalog faceted filters, client integration | [![@Cejp16](https://img.shields.io/badge/Cejp16-181717?style=flat-square&logo=github&logoColor=white)](https://github.com/Cejp16) |
| <a href="https://github.com/leannkirstenn"><img src="https://github.com/leannkirstenn.png?size=96" width="48" height="48" alt="Leann" style="border-radius: 50%;" /><br><b>Leann</b></a> | ![Developer](https://img.shields.io/badge/Developer-333333?style=flat-square)<br>![HTML5](https://img.shields.io/badge/-HTML5-E34F26?style=flat-square&logo=html5&logoColor=white) ![CSS3](https://img.shields.io/badge/-CSS3-1572B6?style=flat-square&logo=css3&logoColor=white) ![JS](https://img.shields.io/badge/-JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black) | Feature development, 48-hour reservation hold flows, test drive booking | [![@leannkirstenn](https://img.shields.io/badge/leannkirstenn-181717?style=flat-square&logo=github&logoColor=white)](https://github.com/leannkirstenn) |

See [`docs/TEAM.md`](docs/TEAM.md) for file ownership and branching rules.

## Troubleshooting

<details>
<summary><strong>The page loads but every API call fails</strong></summary>

You are almost certainly on a different origin. Open `http://localhost:<PORT>/index.html` served by Express, not the file directly or through Live Server.
</details>

<details>
<summary><strong>Boot fails listing missing values</strong></summary>

`.env` is missing or incomplete at the repository root. `DB_HOST`, `DB_USER`, `DB_NAME` and `JWT_SECRET` (32+ characters) are required.
</details>

<details>
<summary><strong><code>EADDRINUSE</code></strong></summary>

Another copy is already listening on that port. Stop it, or change `PORT` in `.env`.
</details>

<details>
<summary><strong><code>npm run smoke</code> fails on a working site</strong></summary>

Smoke expects the standard seed and an empty-ish scratch database. Run `npm run db:seed` against a fresh database, and do not run `npm run dev` first — the suite boots its own app on an ephemeral port.
</details>

<details>
<summary><strong>Icons render as words</strong></summary>

Pages load Phosphor from a CDN. If the icon font is blocked, each icon falls back to its bare class name. Icons are decorative everywhere — nothing depends on them to function.
</details>
