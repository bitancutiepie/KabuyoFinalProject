# Project Guidelines (KaBuyo)

These guidelines are mandatory for any AI assistant (or human) working on this project. **Before making any change, summarize the intended change and ask the user for explicit confirmation. Do not proceed without approval.**

## Project Context

- KaBuyo — automotive marketplace (browse, compare, inquire, reserve cars; admin manages inventory/requests/sales with analytics dashboards).
- **Academic Context**: This is a student capstone final project for an oral defense and demonstration to professors (not a commercial production service). Code, UI flows, and explanations should prioritize clarity, smooth presentations, and resilience against broken states during live faculty evaluation.
- Track: Business Analytics (BA), with System Management elements (inventory and reservations).
- Full PRD: `docs/CARabao_ WebDev Final Proj.md`.
- **Maintainer Status**: Group phase is complete. Joshua (`bitancutiepie`) is the sole developer and maintainer of the entire codebase. The 4-person academic roster in `docs/TEAM.md` is preserved solely for professor grading records and role attribution.

## Run, Verify, Database

- Requires Node >= 20 and npm (`package-lock.json` is committed). `npm install` once.
- `npm run dev` starts the API **and** the site from one origin. Entrypoint is `backend/src/server.js`.
- Port comes from `.env` (`PORT`); code default is `5000`, `.env.example` uses `4000`. Check the boot log rather than assuming.
- Open the site through Express (`http://localhost:<PORT>/index.html`), not VS Code Live Server. `frontend/js/core/api.js` calls relative `/api`, and sessions are same-origin cookies.
- Verification order: `npm run check` → `npm run test:unit` → `npm run smoke` (or `npm test`, which runs all three sequentially).
- `check` runs `node --check` on every shipped JS file and needs no database.
- `test:unit` runs Node's native test runner (`node --test tests/unit/*.test.js`) across pure domain formulas, money calculations, architecture boundaries, UI component contracts, and **both MySQL and PostgreSQL persistence adapters against port contracts**. Unit tests stay database-free and supply fallback environment variables so CI runs cleanly without secrets.
- `npm run smoke` needs a reachable database and the standard seed. It boots its own app on an ephemeral port (do not start `npm run dev` first), writes and cleans up its own rows, and asserts relational invariants (`total >= 6`).
- `npm run db:seed` is safe: it only inserts when `cars` is empty. `npm run db:reset` drops the shared database. `npm run db:seed -- --force` wipes rows. `npm run db:views` replaces the analytics views only.
- `.env` lives at the repo root and is required. Boot fails fast listing missing values. Required: `DB_HOST`, `DB_USER`, `DB_NAME`, `JWT_SECRET` (>= 32 chars). `.env.example` documents TiDB Cloud TLS, local MySQL 8, and PostgreSQL fallback.
- In development (`NODE_ENV !== 'production'`), Express serves static assets with `Cache-Control: no-cache, no-store, must-revalidate` (`maxAge: 0`) so CSS and JS changes reload immediately in the browser without stale cache issues.
- CI runs `npm ci` + `npm run check` + `npm run test:unit`; the smoke job runs when DB secrets are present.

## Architecture

- CommonJS, no build/bundler/transpile step. `backend/src/app.js` exports the Express app (the smoke suite imports it); `backend/src/server.js` pings the DB, listens, then starts the expiry sweeper. Express also serves `frontend/` and uploaded files at `/uploads`.
- Module Structure:
  - Standard CRUD modules (`admin`, `analytics`, `cars`, `consignments`, `engagement`, `users`) live directly in their module roots (`modules/<name>/<name>.routes.js`, `<name>-repository.js`) to eliminate unnecessary deep nesting.
  - The core reservation domain (`modules/reservations/`) strictly preserves full **Hexagonal Architecture** (`domain/`, `application/`, `adapters/`).
  - Supports dual database persistence: **MySQL 8 / TiDB Cloud** and **PostgreSQL** via dynamic driver selection in the composition root container.
- Request path: `backend/src/modules/*/` → persistence pool (`mysql` or `postgres`). Use `ok()` / `fail()` or throw `AppError` inside `asyncHandler`; do not hand-roll `res.json` envelopes.
- API envelope is `{ ok: true, data }` or `{ ok: false, error: { code, message, fields? } }`. Validation errors put per-field messages in `fields`.
- Auth is a JWT in the httpOnly `kabuyo_token` cookie, not a Bearer header. `attachUser` runs on every request; use `requireAuth` / `requireRole('admin')`. The cookie is `secure` only when `NODE_ENV=production`.
- Business numbers live in `backend/src/shared/infrastructure/config/env.js` and are served via `GET /api/config` (48-hour hold, 2% deposit, 6.5% commission). Do not hardcode them in frontend pages or routes; read them via `KabuyoApi.business.*` (with safe defaults). `backend/src/modules/reservations/adapters/outbound/scheduler/expiry-sweeper.js` is the only authority on hold expiry.
- Database is MySQL 8 / TiDB / PostgreSQL. `database/schema/schema.sql` has 11 tables + 5 analytics views; `database/seeds/seed.sql` has the demo data. Admin "delete" hides a car (`status = 'hidden'`); it never hard-deletes.
- Frontend is plain HTML + classic scripts (IIFEs, no ES modules). Each page loads `css/base/styles.css`, then its own `css/pages/<page>.css` — see the full stylesheet order under Frontend Design System. Page scripts load `js/core/api.js` before their own file and call `KabuyoApi.*`; bare `fetch('/api/...')` is forbidden.
- Confirmation Modals: Native browser popups (`window.confirm()`) are strictly forbidden. High-stakes actions (hold release, sale completion, consignment rejection, sign out) must use `await KabuyoModal.confirm({ title, message, tone, icon })` from `frontend/js/components/modal.js`.
- Page context comes from query strings (`?carId=`, `?ref=`). Reservations are server-owned, not kept in `localStorage` (only the sell form caches a draft there).
- `docs/API.md` is the endpoint contract: update it before changing request/response shapes. `DESIGN.md` is the visual contract (glass tokens, recipes, fallbacks). `README.md` covers install, run, scripts and structure.

## Frontend Design System (Glassmorphism 2.0)

The whole site shares one glass language. It is not a free-for-all; these rules keep pages from drifting apart.

- `frontend/css/base/glass-core.css` holds the tokens and primitives (`--lg-*` variables, `.lg-glass`, `.lg-spotlight`, `.lg-ambient`, `.lg-orb`, header/nav chrome). **Never fork a token into a page file.** Change it here and every page follows.
- A page's own look belongs in `frontend/css/pages/<page>-glass.css`. It is an overlay: it may re-group layout inside sections and restyle surfaces, but it must not delete or rewrite base rules from `<page>.css`.
- Required `<head>` load order: `css/base/styles.css` → `css/pages/<page>.css` → `css/base/motion.css` → `css/base/glass-core.css` → `css/pages/<page>-glass.css` → `css/base/page-transitions.css`. Transition rules go last so they win.
- Surfaces need light to refract. A page with glass but no `.lg-ambient` layer reads as flat grey. Add the ambient block, not more blur.
- Monochrome palette only: white and grey. No rainbow accents, no coloured status pills, no gradient text, no oversized glow. Light bleeds through rims, never over text.
- Every clickable control gets a Phosphor icon **left of** its label, and the icon must contrast with that button's background (dark icon on white buttons, white icon on glass). Material Symbols is legacy — do not add new ones.
- Body copy must clear ~4.5:1 against the glass it actually sits on. Contrast tiers used site-wide: value `#ffffff` → label `#b6bdc4` → body `#b3bac1` → note `#a2aab2`. Small tracked labels are 10.5px minimum; 9.5px is too small at these tint levels.

### Page transitions

- Driven by native cross-document View Transitions (`@view-transition { navigation: auto }`) in `page-transitions.css`, with a CSS fade fallback. An inline head script adds `html.kb-vt` so CSS can feature-detect; `document.documentElement.classList.contains('kb-vt')` must be `true` in Chrome for the native path.
- `frontend/js/components/transitions.js` orchestrates, prefetches, and guards against double navigation. `frontend/js/components/motion.js` gates scroll reveals on arrival.
- **The navbar has no `view-transition-name`.** Shared nav elements were removed on purpose: rescaling the pill between pages blew it up and bled it across the header. The nav crossfades with the root instead and looks static because it occupies the same slot.
- Animate only GPU-friendly properties (opacity, transform). Respect `prefers-reduced-motion`. Preserve URLs and history: never replace navigation with JS.
- The transition is one continuous upward motion — old page drifts up opaque, new page fades and rises — over a `#0b0c0e` view-transition backdrop.

### Third-party embeds

- The contact page embeds Google Maps through the no-key endpoints (`maps.google.com/maps?...&output=embed`). Google's `/maps/@…/data=…` viewer URLs send `X-Frame-Options: SAMEORIGIN` and **cannot** be iframed — link to them instead.
- Never cover the embed's logo or attribution with overlay chrome. Labels and controls sit in a bar below the map.
- Embeds are `loading="lazy"` and carry a `title` for screen readers.

## Working Rules

- Always summarize intended changes and ask for confirmation before editing, deleting, or creating files, or running commands that change state.
- Do not ship a front-end-only solution; the Node/Express backend is required.
- Do not ship non-responsive layouts.
- The design system is the contract, not Figma. Figma stays a useful reference, but the glass language in `DESIGN.md` and `glass-core.css` wins where they disagree. Preserve the visual result of an existing page when you touch it; do not redesign it as a side effect of a functional change.
- Prefer incremental, non-breaking changes; preserve existing working functionality.

## Git & Solo Maintainer Workflow

Joshua (`bitancutiepie`) owns and manages the entire repository. Multi-person file lockouts and artificial branch bottlenecks are decommissioned.

- **`dev` (Working Trunk)**:
  - `dev` is the primary integration branch.
  - As sole maintainer, Joshua can commit and push directly to `dev` for routine enhancements, bug fixes, UI polishes, and chores, provided that local checks pass first (`npm run check && npm run test:unit`).
- **Feature Branches & PRs (Optional / High-Impact work)**:
  - Use short-lived branches (`feat/<slug>`, `fix/<slug>`, `chore/<slug>`) and PRs into `dev` when building substantial/risky new features or when you want GitHub Actions CI to validate the changes in isolation before merging.
- **`main` (Production / Demo Release)**:
  - `main` is reserved for stable releases, professor demonstration versions, and production deployments.
  - Update `main` strictly by releasing/merging from `dev` (via PR or clean fast-forward sync). Never commit unverified experimental work directly to `main`.
- **Forbidden Git Actions**:
  - Never run `git push --force` on shared remote branches (`dev`, `main`).
  - Never run destructive commands like `git reset --hard` or `git clean -fd` without explicit user confirmation.
  - Never use blind `git add .` — always stage explicit paths or check `git status` first.
  - Never commit `.env*`, `node_modules/`, logs, build output, or any binary/file over 5 MB.
- **GitHub CLI (`gh`)**:
  - You are authorized to use `gh` for viewing, creating, checking status, and merging PRs (`gh pr view`, `gh pr checks`, `gh pr merge`, etc.).
