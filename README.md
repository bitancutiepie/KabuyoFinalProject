<!-- prettier-ignore -->
<div align="center">

<img src="./frontend/assets/ui/logo.png" alt="KaBuyo Logo" height="72" />

# KaBuyo

**A modern automotive marketplace where buyers browse, compare, and reserve certified vehicles — and staff manage inventory, reservations, and showroom telemetry from a single analytics dashboard.**

[![CI](https://img.shields.io/github/actions/workflow/status/bitancutiepie/KabuyoFinalProject/ci.yml?branch=main&label=CI&style=flat-square)](https://github.com/bitancutiepie/KabuyoFinalProject/actions)
![Node.js](https://img.shields.io/badge/Node.js-%3E%3D20-3c873a?style=flat-square&logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-000000?style=flat-square&logo=express&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8%20%2F%20TiDB-4479a1?style=flat-square&logo=mysql&logoColor=white)
![Unit Tests](https://img.shields.io/badge/tests-29%20passed-brightgreen?style=flat-square)
![No build step](https://img.shields.io/badge/build-none-lightgrey?style=flat-square)

[Overview](#overview) • [Screenshots](#screenshots) • [Key Features](#key-features) • [Architecture](#architecture) • [Getting Started](#getting-started) • [Verification](#verification) • [Configuration](#configuration) • [Scripts](#scripts) • [Project Structure](#project-structure) • [Design System](#design-system) • [Team](#team) • [Troubleshooting](#troubleshooting)

</div>

KaBuyo is a full-stack automotive marketplace built for Batangas and Philippine dealership networks. Buyers get faceted inventory search, interactive 3D comparison animations, an app-like mobile matrix, and a 48-hour hold guarantee backed by a deposit. Dealership staff manage inventory, inspect consignment dossiers, resolve leads, and monitor showroom telemetry via database-backed analytics views.

The front end is pure vanilla HTML, modern CSS, and classic JavaScript — no bundler, no framework overhead, and zero transpile step. Express serves both the JSON REST API and the static site from a unified origin, ensuring seamless same-origin cookies and predictable relative `/api` networking.

> [!NOTE]
> This project was developed as a comprehensive WebDev Final Project on the **Business Analytics** track, featuring hexagonal architecture, domain invariants, and relational analytics views. Full functional specifications are detailed in [`docs/CARabao_ WebDev Final Proj.md`](docs/CARabao_%20WebDev%20Final%20Proj.md).

---

## Overview

A single Node process powers the application. On boot, `backend/src/server.js` verifies database connectivity, mounts the Express application, and starts the automated reservation-expiry sweeper.

```text
browser ──► Express (backend/src/app.js)
             ├── /api/*      inbound HTTP adapters → domain ports → mysql2 pool
             ├── /uploads/*  consignment photography & documentation uploads
             └── /*          static client pages & Glassmorphism 2.0 styles
```

All API endpoints follow a standardized JSON envelope:

```jsonc
// Success
{ "ok": true, "data": { /* payload */ } }

// Failure
{ "ok": false, "error": { "code": "VALIDATION_FAILED", "message": "...", "fields": { "email": "..." } } }
```

Authentication uses signed JWTs stored in `httpOnly` `kabuyo_token` session cookies. CSRF and token leakage are eliminated by keeping authentication strictly same-origin.

---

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

---

## Key Features

### Marketplace & Discovery
- **Faceted Inventory Search**: Dynamic filtering by body architecture, manufacturer, fuel type, transmission, and budget ranges with instant URL query synchronization.
- **WebGL Grainy Showcase**: Interactive GLSL shader carousel with procedural film grain, specular refraction, and fluid momentum dragging.
- **Ambient Pixel Atmosphere**: Cursor-reactive sticky canvas background providing interactive spatial depth behind editorial vehicles.
- **Micro-Interactions & Animations**: Hardware-accelerated transitions (`cubic-bezier(0.22, 1, 0.36, 1)`), subtle card lift, active press states, and badge pops.
- **3D "Fly-to-Dock" Animation**: Selecting a vehicle launches an animated clone in a 3D arc into the floating compare dock with parabolic suction impact.
- **Capacity Management**: Inventory comparison capped to 3 vehicles with shake alerts upon reaching limit.

### Parallel Comparison Matrix
- **Desktop 4-Column Layout**: High-density spec audit table comparing core valuation, powertrain, cabin architecture, and inspection guarantees.
- **Mobile 2-Vehicle Experience (< 768px)**:
  - Unpinned shortlist column converted into a compact top status bar and glassmorphic bottom-sheet selector.
  - Full-width 2-column side-by-side grid (`1fr 1fr`) with zero horizontal overflow or clipping on 393px phone screens.
  - Sticky full-width spec labels floating cleanly above value cells.
  - Sticky mini-header pinned below navigation during vertical scrolling.
  - **Highlight Differences Toggle**: Illuminates differing rows with specular glass highlights while dimming identical specs.

### Reservations & Invariants
- **Atomic 48-Hour Holds**: 2% deposit reservation backed by database-level transactions (`SELECT ... FOR UPDATE`), preventing double-claims.
- **Autonomous Sweeper**: Periodic background task identifies and expires stale reservations, releasing vehicle holds cleanly.
- **Glassmorphism 2.0 Confirmation Modals**: Accessible, asynchronous native `<dialog>` component (`KabuyoModal.confirm()`) with GPU keyframe animations protecting hold releases, purchase completions, and session sign-outs.
- **Test-Drive & Inspection Reviews**: Public booking workflow with authenticated review submission.

### Consignment & Sales
- **Guided 10-Angle Upload**: Structured seller intake with photo guidance, ownership verification, and automatic orphaned-file cleanup.
- **Commission Engine**: Server-calculated 6.5% dealer commission fee governed by dynamic domain config (`GET /api/config`).

### Admin Intelligence & Operations
- **Interactive Metric Toggle (Valuation vs. Volume)**: Executive switcher instantly toggles Sales Velocity, Inventory Distribution, and Top Brands charts between gross Philippine Peso (₱) valuation and unit counts.
- **Executive KPIs**: Real-time computation of Average Transaction Value (ATV) and Funnel Sell-Through Conversion Rate.
- **Analytics Feeds**: Real-time sales velocities, inventory health, price distribution, and funnel conversions fed directly from SQL analytics views.
- **Soft Deletion**: Inventory removals archive listings (`status = 'hidden'`) rather than destroying historic records.
- **Operational Ledgers**: Customer inquiry inbox, review moderation, and CSV export capabilities.

---

## Architecture

KaBuyo follows clean **Hexagonal Architecture (Ports and Adapters)** for core reservation invariants while keeping standard CRUD modules lightweight and flat:

```text
backend/src/
├── modules/
│   ├── admin/            # admin.routes.js & admin-repository.js
│   ├── analytics/        # analytics.routes.js & analytics-repository.js
│   ├── cars/             # cars.routes.js & car-repository.js
│   ├── consignments/     # sell.routes.js & consignment-repository.js
│   ├── engagement/       # inquiries, reviews, testdrives routes & repositories
│   ├── users/            # auth.routes.js & user-repository.js
│   └── reservations/     # Hexagonal Architecture core
│       ├── domain/       # Core business invariants & money calculations
│       ├── application/  # Ports & use cases (reserve-car, claim, list, expire)
│       └── adapters/     # Inbound HTTP routes & outbound MySQL persistence
├── shared/               # Domain policies, MySQL connection pool, environment config
└── bootstrap/            # Dependency injection container & composition root
```

---

## Getting Started

### Prerequisites
- **Node.js**: `>= 20.0.0`
- **npm**: Committed `package-lock.json`
- **Database**: Reachable MySQL 8 or TiDB Cloud instance

### Installation

```bash
# 1. Clone repository
git clone https://github.com/bitancutiepie/KabuyoFinalProject.git
cd KabuyoFinalProject

# 2. Install dependencies
npm install

# 3. Configure environment
cp .env.example .env     # Windows PowerShell: Copy-Item .env.example .env

# 4. Seed initial database (inserts 12 certified Philippine vehicles & demo leads)
npm run db:seed

# 5. Start development server
npm run dev
```

Open **<http://localhost:5000/index.html>** in your browser.

> [!IMPORTANT]
> Always access the application through the Express port (`http://localhost:5000`), not via VS Code Live Server or raw file paths. Relative `/api` calls and `httpOnly` session cookies require a unified origin.

> [!TIP]
> The active port is governed by `PORT` in `.env`. Default is `5000`. Check the boot console logs to confirm the active port.

### Demo Credentials

| Account | Email | Password | Access Level |
|---|---|---|---|
| **Admin** | `admin@kabuyo.ph` | `Admin123!` | Full admin console (`/admin/index.html`), inventory CRUD, analytics |
| **Buyer** | `buyer@kabuyo.ph` | `Buyer123!` | Client catalog, test drives, vehicle reservations |

---

## Verification

The repository includes static syntax checking, fast in-memory unit tests, and database-backed smoke testing:

```bash
# Syntax check all 101 JavaScript files (no DB required)
npm run check

# Fast in-memory domain invariant, analytics, and modal unit tests (29 tests, ~200ms)
npm run test:unit

# End-to-end smoke tests against a test database
npm run smoke

# Full pipeline: check → test:unit → smoke
npm test
```

> [!TIP]
> `npm run check` and `npm run test:unit` require zero external dependencies and execute in milliseconds, making them ideal for quick pre-commit validation.

---

## Configuration

Settings are declared in `.env` at the project root. Missing required keys fail fast on boot with descriptive diagnostics:

| Key | Required | Default | Description |
|---|---|---|---|
| `DB_HOST` | Yes | `localhost` | Database host |
| `DB_USER` | Yes | `root` | Database user |
| `DB_NAME` | Yes | `kabuyo` | Database schema name |
| `JWT_SECRET` | Yes | — | Secret for signing session cookies (minimum 32 characters) |
| `DB_PASSWORD` | No | `""` | Database password |
| `DB_PORT` | No | `3306` | Database connection port |
| `DB_SSL` | No | `false` | Enable TLS (required for TiDB Cloud) |
| `PORT` | No | `5000` | HTTP server port |
| `COOKIE_NAME` | No | `kabuyo_token` | Session cookie identifier |
| `RESERVATION_HOURS` | No | `48` | Default vehicle hold duration (hours) |
| `DEPOSIT_RATE` | No | `0.02` | Hold deposit percentage (`0.02` = 2%) |
| `COMMISSION_RATE` | No | `0.065` | Seller consignment commission (`0.065` = 6.5%) |

---

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Starts server with `nodemon` file watching |
| `npm start` | Starts production server without watcher |
| `npm run check` | Runs `node --check` across all shipped JS files |
| `npm run test:unit` | Executes Node native test runner on in-memory domain tests |
| `npm run smoke` | Runs end-to-end reservation and inventory smoke tests |
| `npm test` | Sequentially executes `check`, `test:unit`, and `smoke` |
| `npm run db:seed` | Populates demo data (safe: only runs when `cars` table is empty) |
| `npm run db:views` | Recreates SQL analytics views |
| `npm run db:reset` | **Owner only.** Drops and recreates the entire schema |

---

## Project Structure

```text
KabuyoFinalProject/
├── .agents/
│   └── skills/                 # Agent skills (create-readme, ui-ux-pro-max, etc.)
├── backend/
│   └── src/
│       ├── app.js              # Express app definition & route assembly
│       ├── server.js           # DB connection, port listener, sweeper init
│       ├── modules/            # Domain modules (admin, auth, cars, reservations, etc.)
│       ├── shared/             # Domain policies, MySQL pool, env configuration
│       └── bootstrap/          # Dependency injection container
├── database/
│   ├── schema/
│   │   └── schema.sql          # 11 tables + 5 SQL analytics views
│   └── seeds/
│       └── seed.sql            # 12 demo cars, customer leads, verified reservations
├── tests/
│   ├── unit/                   # In-memory domain policy and adapter tests
│   └── smoke/                  # End-to-end integration test suites
├── frontend/
│   ├── *.html                  # 18 client pages (cars, compare, sell, index, etc.)
│   ├── admin/                  # Analytics dashboard interface
│   ├── css/
│   │   ├── base/               # styles.css, glass-core.css, motion.css, page-transitions.css
│   │   └── pages/              # Per-page overlays (<page>-glass.css)
│   ├── js/
│   │   ├── core/               # api.js API client wrapper
│   │   ├── components/         # Navigation, glass interactions, transitions
│   │   └── pages/              # Per-page logic (cars.js, compare.js, admin.js)
│   └── assets/                 # Vehicle photography, branding icons, backgrounds
├── docs/                       # PRD, API contract, team ownership, runbooks
├── DESIGN.md                   # Glassmorphism 2.0 design system contract
└── AGENTS.md                   # Operational guidelines for developers and AI agents
```

---

## Design System

KaBuyo features a unified **Glassmorphism 2.0** visual language. Surfaces are built with multi-layered specular highlights, radial glare fields, and backdrop blurs that adapt to viewport context:

- **Tokens & Foundations**: Standardized in `frontend/css/base/glass-core.css` (`--lg-*` variables).
- **Per-Page Overlays**: Page-scoped styling lives strictly in `frontend/css/pages/<page>-glass.css`.
- **View Transitions**: Native cross-document View Transitions (`@view-transition`) with upward elevation drift and CSS fade fallbacks.
- **Monochrome Tiers**: High-contrast typography strictly checked for accessibility (`#ffffff`, `#b6bdc4`, `#b3bac1`, `#a2aab2`).
- **Phosphor Icons**: Cohesive iconography placed left of interactive control labels.

Consult [`DESIGN.md`](DESIGN.md) for full design system rules and tokens.

---

## Team

Built by the **KaBuyo team** for the WebDev Final Project (Business Analytics track).

| Contributor | Role & Stack | Focus Areas | GitHub Profile |
|:---:|:---:|---|:---:|
| <a href="https://github.com/bitancutiepie"><img src="https://github.com/bitancutiepie.png?size=96" width="48" height="48" alt="Joshua" style="border-radius: 50%;" /><br><b>Joshua</b></a> | ![Main Developer](https://img.shields.io/badge/Main%20Developer-000000?style=flat-square)<br>![HTML5](https://img.shields.io/badge/-HTML5-E34F26?style=flat-square&logo=html5&logoColor=white) ![CSS3](https://img.shields.io/badge/-CSS3-1572B6?style=flat-square&logo=css3&logoColor=white) ![JS](https://img.shields.io/badge/-JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black) | System architecture, server core, session-cookie auth, admin dashboard, code reviews & release management | [![@bitancutiepie](https://img.shields.io/badge/bitancutiepie-181717?style=flat-square&logo=github&logoColor=white)](https://github.com/bitancutiepie) |
| <a href="https://github.com/adrianbalbuena26"><img src="https://github.com/adrianbalbuena26.png?size=96" width="48" height="48" alt="Adrian" style="border-radius: 50%;" /><br><b>Adrian</b></a> | ![Designer](https://img.shields.io/badge/Designer-24292e?style=flat-square)<br>![Figma](https://img.shields.io/badge/-Figma-F24E1E?style=flat-square&logo=figma&logoColor=white) | Figma UI/UX design, wireframes, high-fidelity prototypes, component specs & visual assets | [![@adrianbalbuena26](https://img.shields.io/badge/adrianbalbuena26-181717?style=flat-square&logo=github&logoColor=white)](https://github.com/adrianbalbuena26) |
| <a href="https://github.com/Cejp16"><img src="https://github.com/Cejp16.png?size=96" width="48" height="48" alt="Cejei" style="border-radius: 50%;" /><br><b>Cejei</b></a> | ![Developer](https://img.shields.io/badge/Developer-333333?style=flat-square)<br>![HTML5](https://img.shields.io/badge/-HTML5-E34F26?style=flat-square&logo=html5&logoColor=white) ![CSS3](https://img.shields.io/badge/-CSS3-1572B6?style=flat-square&logo=css3&logoColor=white) ![JS](https://img.shields.io/badge/-JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black) | Feature development, catalog faceted filters, client integration | [![@Cejp16](https://img.shields.io/badge/Cejp16-181717?style=flat-square&logo=github&logoColor=white)](https://github.com/Cejp16) |
| <a href="https://github.com/leannkirstenn"><img src="https://github.com/leannkirstenn.png?size=96" width="48" height="48" alt="Leann" style="border-radius: 50%;" /><br><b>Leann</b></a> | ![Developer](https://img.shields.io/badge/Developer-333333?style=flat-square)<br>![HTML5](https://img.shields.io/badge/-HTML5-E34F26?style=flat-square&logo=html5&logoColor=white) ![CSS3](https://img.shields.io/badge/-CSS3-1572B6?style=flat-square&logo=css3&logoColor=white) ![JS](https://img.shields.io/badge/-JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black) | Feature development, 48-hour reservation hold flows, test drive booking | [![@leannkirstenn](https://img.shields.io/badge/leannkirstenn-181717?style=flat-square&logo=github&logoColor=white)](https://github.com/leannkirstenn) |

---

## Troubleshooting

<details>
<summary><strong>The page loads but every API call fails</strong></summary>

You are likely accessing the site from an unauthorized origin or a `file://` / Live Server URL. Open `http://localhost:<PORT>/index.html` directly from Express.
</details>

<details>
<summary><strong>Boot fails listing missing values</strong></summary>

`.env` is missing or incomplete at the repository root. Ensure `DB_HOST`, `DB_USER`, `DB_NAME`, and a `JWT_SECRET` (at least 32 characters) are declared.
</details>

<details>
<summary><strong><code>EADDRINUSE</code> port collision</strong></summary>

Another process is already bound to the configured port. Terminate the conflicting process or change `PORT` in `.env`.
</details>

<details>
<summary><strong><code>npm run smoke</code> fails on a working site</strong></summary>

The smoke suite boots its own ephemeral server instance and expects clean database fixtures. Do not run `npm run dev` in parallel, and ensure `npm run db:seed` has been run on a scratch database.
</details>

<details>
<summary><strong>Icons render as raw text labels</strong></summary>

Phosphor icons are loaded via CDN. If external font delivery is blocked on your network, icons degrade safely to text labels without breaking functionality.
</details>
