<!-- prettier-ignore -->
<div align="center">

<img src="./frontend/assets/ui/logo.png" alt="KaBuyo Logo" height="72" />

# KaBuyo

**A modern automotive marketplace where buyers browse, compare, and reserve certified vehicles — and staff manage inventory, reservations, and showroom telemetry from a single analytics dashboard.**

[![CI](https://github.com/bitancutiepie/KabuyoFinalProject/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/bitancutiepie/KabuyoFinalProject/actions/workflows/ci.yml)
![Node.js](https://img.shields.io/badge/Node.js-%3E%3D20-3c873a?style=flat-square&logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-000000?style=flat-square&logo=express&logoColor=white)
![Database](https://img.shields.io/badge/Database-MySQL%20%2F%20TiDB%20%26%20PostgreSQL-4479a1?style=flat-square&logo=mysql&logoColor=white)
![Unit Tests](https://img.shields.io/badge/tests-52%20passed-brightgreen?style=flat-square)
![Architecture](https://img.shields.io/badge/architecture-hexagonal-informational?style=flat-square)

[Quickstart](#quickstart) • [Visual Showcase](#visual-showcase) • [Core Capabilities](#core-capabilities) • [Architecture](#architecture) • [Verification](#verification) • [Configuration](#configuration) • [Team](#academic-team--maintainer) • [Troubleshooting](#troubleshooting)

</div>

---

KaBuyo is an end-to-end automotive marketplace designed for regional Philippine dealership networks. It pairs an immersive, hardware-accelerated **Glassmorphism 2.0** front end with a resilient Node.js backend built on **Hexagonal Architecture** and database-backed analytics views.

> [!NOTE]
> Developed as a capstone final project on the **Business Analytics (BA)** track with System Management elements. For complete specifications, see [`docs/CARabao_ WebDev Final Proj.md`](docs/CARabao_%20WebDev%20Final%20Proj.md).

---

## Quickstart

### Prerequisites
- **Node.js**: `>= 20.0.0`
- **Database**: Local MySQL 8, TiDB Cloud, or PostgreSQL

### 3-Step Setup

```bash
# 1. Clone repository & install dependencies
git clone https://github.com/bitancutiepie/KabuyoFinalProject.git
cd KabuyoFinalProject
npm install

# 2. Configure environment (copy template)
cp .env.example .env     # Windows PowerShell: Copy-Item .env.example .env

# 3. Seed demo catalog & launch
npm run db:seed
npm run dev
```

Open **`http://localhost:5000/index.html`** in your browser.

> [!IMPORTANT]
> Access the site via the Express server origin (`http://localhost:5000`), never via VS Code Live Server or raw HTML paths. API routing (`/api`) and session authentication rely on a unified same-origin cookie.

### Demo Credentials

| Role | Email | Password | Access / Capabilities |
|---|---|---|---|
| **Admin** | `admin@kabuyo.ph` | `Admin123!` | Management console (`/admin/index.html`), inventory CRUD, analytics |
| **Buyer** | `buyer@kabuyo.ph` | `Buyer123!` | Catalog search, 2-car comparison, test drive bookings, 48-hr holds |

---

## Visual Showcase

| Landing Page | Vehicle Catalog |
|:---:|:---:|
| [![Landing Page](docs/screenshots/landing.png)](docs/screenshots/landing.png) | [![Vehicle Catalog](docs/screenshots/catalog.png)](docs/screenshots/catalog.png) |
| *Hero showcase with quick filters, 48-hour hold badge & regional dealership spotlight* | *Certified vehicle listings with faceted filters, budget range slider & comparison drawer* |

| Side-by-Side Comparison | Vehicle Details |
|:---:|:---:|
| [![Comparison Matrix](docs/screenshots/compare.png)](docs/screenshots/compare.png) | [![Vehicle Details](docs/screenshots/details.png)](docs/screenshots/details.png) |
| *Parallel audit matrix comparing valuations, specifications & reservation status* | *Multi-angle inspection gallery, cash guarantee & 48-hour deposit reservation* |

| Seller Consignment Flow | Admin Analytics Dashboard |
|:---:|:---:|
| [![Consignment Flow](docs/screenshots/sell.png)](docs/screenshots/sell.png) | [![Admin Analytics](docs/screenshots/admin-dashboard.png)](docs/screenshots/admin-dashboard.png) |
| *Structured intake with 10-angle photo guidance & server-computed 6.5% commission* | *Live showroom telemetry: KPI counters, pending action queues & SQL-fed trends* |

> Full desktop (`1440×900`) and mobile (`390×844`) captures for all 14 pages are in [`docs/screenshots/desktop/`](docs/screenshots/desktop/) and [`docs/screenshots/mobile/`](docs/screenshots/mobile/). For the capstone presentation plan, see [`docs/PRESENTATION_GUIDE.docx`](docs/PRESENTATION_GUIDE.docx).

---

## Core Capabilities

### 1. Discovery & Comparison
- **Faceted Inventory Search**: Instant filtering across body architecture, brand, fuel, transmission, and price with automatic URL synchronization.
- **Grainy GLSL Shader Showcase**: Hardware-accelerated WebGL carousel featuring procedural film grain and specular refraction.
- **Side-by-Side Audit Matrix**: Desktop 2-vehicle spec comparison and an optimized mobile view (`< 768px`) with sticky mini-headers and a difference highlighter.
- **3D Fly-to-Dock Animation**: Selecting a vehicle launches an animated clone along a 3D parabolic arc into the floating dock.

### 2. Reservations & Domain Invariants
- **Atomic 48-Hour Holds**: 2% deposit reservation backed by database transactions (`SELECT ... FOR UPDATE`), preventing double-claims.
- **Autonomous Sweeper**: Periodic background worker automatically expires stale holds and reopens vehicle availability.
- **Glassmorphism 2.0 Dialogs**: Accessible `<dialog>` modal component (`KabuyoModal.confirm()`) replacing native browser popups for high-stakes decisions.

### 3. Consignment & Dealership Operations
- **Guided 10-Angle Upload**: Structured intake with angle guides, ownership verification, and orphaned upload cleanup.
- **Commission Calculations**: Domain-enforced 6.5% dealer commission served dynamically via `/api/config`.
- **Soft Deletion**: Inventory removals archive vehicles (`status = 'hidden'`) preserving relational history.

### 4. Business Analytics & Reporting
- **Metric Toggles**: Instant switching between Philippine Peso (₱) valuation and unit volume across sales, inventory, and brand distribution charts.
- **Executive KPIs**: Automated real-time calculations for Average Transaction Value (ATV) and Funnel Conversion Rates.
- **Relational SQL Views**: 5 dedicated analytics views power live charts without manual ETL.

---

## Architecture

KaBuyo isolates business invariants using **Hexagonal Architecture (Ports and Adapters)** for reservations while keeping standard CRUD modules modular and flat:

```text
browser ──► Express (backend/src/app.js)
             ├── /api/*      inbound HTTP routes → domain use cases → persistence adapters
             │                └── Drivers: MySQL 8 / TiDB Cloud OR PostgreSQL (Dynamic DI)
             ├── /uploads/*  consignment vehicle photos & inspection documentation
             └── /*          static client pages & Glassmorphism 2.0 design system
```

### Module Layout

```text
backend/src/
├── modules/
│   ├── reservations/     # Hexagonal Architecture core
│   │   ├── domain/       # Core hold invariants & money calculation rules
│   │   ├── application/  # Ports & use cases (reserve, claim, list, expire)
│   │   └── adapters/     # Inbound HTTP routes & outbound persistence adapters
│   ├── admin/            # Inventory management, leads ledger, telemetry
│   ├── analytics/        # Business analytics endpoints & SQL view adapters
│   ├── cars/             # Public vehicle catalog & filter queries
│   ├── consignments/     # Vehicle intake & guided photo uploads
│   ├── engagement/       # Reviews, inquiries & test-drive bookings
│   └── users/            # Authentication, JWT cookies & access control
├── shared/               # Domain policies, MySQL & Postgres pools, environment config
└── bootstrap/            # Dependency injection container & composition root
```

---

## Verification

The test suite runs with zero database dependencies and validates syntax, domain policies, and persistence adapters in milliseconds:

```bash
# 1. Syntax check 90 JavaScript files (no DB required)
npm run check

# 2. Fast in-memory unit tests (52 tests: domain logic, policies, and both DB adapters)
npm run test:unit

# 3. End-to-end integration smoke tests (requires reachable DB)
npm run smoke

# 4. Full CI sequence (check → test:unit → smoke)
npm test
```

---

## Configuration

Settings are declared in `.env` at the project root. Missing required keys fail fast on boot:

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `DB_HOST` | Yes | `localhost` | Database host |
| `DB_USER` | Yes | `root` | Database user |
| `DB_NAME` | Yes | `kabuyo` | Database schema name |
| `JWT_SECRET` | Yes | — | Secret for session cookie signing (minimum 32 characters) |
| `DB_PASSWORD` | No | `""` | Database password |
| `DB_PORT` | No | `3306` | Database port (`3306` for MySQL, `5432` for Postgres) |
| `DB_SSL` | No | `false` | Enable TLS (required for TiDB Cloud) |
| `PORT` | No | `5000` | Application HTTP port |
| `RESERVATION_HOURS` | No | `48` | Vehicle hold duration (hours) |
| `DEPOSIT_RATE` | No | `0.02` | Hold deposit percentage (`0.02` = 2%) |
| `COMMISSION_RATE` | No | `0.065` | Seller consignment commission (`0.065` = 6.5%) |

---

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Starts server with `nodemon` live reload |
| `npm start` | Starts server in production mode |
| `npm run check` | Validates syntax across all 90 shipped JavaScript files |
| `npm run test:unit` | Runs Node's native test runner on in-memory domain and adapter suites |
| `npm run smoke` | Boots an ephemeral instance to test database integration and invariants |
| `npm test` | Runs the full verification pipeline sequentially (`check` → `test:unit` → `smoke`) |
| `npm run db:seed` | Populates demo catalog (safe: only inserts if `cars` table is empty) |
| `npm run db:views` | Recreates SQL analytics views |
| `npm run db:reset` | Drops and recreates the entire database schema |

---

## Academic Team & Maintainer

Developed for the **WebDev Final Project (Business Analytics Track)**.

| Contributor | Role & Stack | Key Contributions | GitHub Profile |
|:---:|:---:|---|:---:|
| <a href="https://github.com/bitancutiepie"><img src="https://github.com/bitancutiepie.png?size=96" width="48" height="48" alt="Joshua" style="border-radius: 50%;" /><br><b>Joshua</b></a> | ![Lead Architect](https://img.shields.io/badge/Lead%20Architect-000000?style=flat-square)<br>![HTML5](https://img.shields.io/badge/-HTML5-E34F26?style=flat-square&logo=html5&logoColor=white) ![CSS3](https://img.shields.io/badge/-CSS3-1572B6?style=flat-square&logo=css3&logoColor=white) ![JS](https://img.shields.io/badge/-JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black) | System architecture, server core, session-cookie auth, admin dashboard, deployment, active maintainer | [![@bitancutiepie](https://img.shields.io/badge/bitancutiepie-181717?style=flat-square&logo=github&logoColor=white)](https://github.com/bitancutiepie) |
| <a href="https://github.com/adrianbalbuena26"><img src="https://github.com/adrianbalbuena26.png?size=96" width="48" height="48" alt="Adrian" style="border-radius: 50%;" /><br><b>Adrian</b></a> | ![Designer](https://img.shields.io/badge/Designer-24292e?style=flat-square)<br>![Figma](https://img.shields.io/badge/-Figma-F24E1E?style=flat-square&logo=figma&logoColor=white) | UI/UX design review, visual wireframes, high-fidelity prototypes, asset curation | [![@adrianbalbuena26](https://img.shields.io/badge/adrianbalbuena26-181717?style=flat-square&logo=github&logoColor=white)](https://github.com/adrianbalbuena26) |
| <a href="https://github.com/Cejp16"><img src="https://github.com/Cejp16.png?size=96" width="48" height="48" alt="Cejei" style="border-radius: 50%;" /><br><b>Cejei</b></a> | ![Developer](https://img.shields.io/badge/Developer-333333?style=flat-square)<br>![HTML5](https://img.shields.io/badge/-HTML5-E34F26?style=flat-square&logo=html5&logoColor=white) ![CSS3](https://img.shields.io/badge/-CSS3-1572B6?style=flat-square&logo=css3&logoColor=white) ![JS](https://img.shields.io/badge/-JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black) | Assisted with catalog faceted filter UI and client integration | [![@Cejp16](https://img.shields.io/badge/Cejp16-181717?style=flat-square&logo=github&logoColor=white)](https://github.com/Cejp16) |
| <a href="https://github.com/leannkirstenn"><img src="https://github.com/leannkirstenn.png?size=96" width="48" height="48" alt="Leann" style="border-radius: 50%;" /><br><b>Leann</b></a> | ![Developer](https://img.shields.io/badge/Developer-333333?style=flat-square)<br>![HTML5](https://img.shields.io/badge/-HTML5-E34F26?style=flat-square&logo=html5&logoColor=white) ![CSS3](https://img.shields.io/badge/-CSS3-1572B6?style=flat-square&logo=css3&logoColor=white) ![JS](https://img.shields.io/badge/-JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black) | Assisted with reservation hold client forms and test-drive flows | [![@leannkirstenn](https://img.shields.io/badge/leannkirstenn-181717?style=flat-square&logo=github&logoColor=white)](https://github.com/leannkirstenn) |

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

Phosphor icons load via CDN. If external font delivery is blocked on your network, icons degrade safely to clean text labels without breaking functionality.
</details>
