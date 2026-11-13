# Project Guidelines (KaBuyo)

These guidelines are mandatory for any AI assistant (or human) working on this project. **Before making any change, summarize the intended change and ask the user for explicit confirmation. Do not proceed without approval.**

## Project Context

- KaBuyo — automotive marketplace (browse, compare, inquire, reserve cars; admin manages inventory/requests/sales with analytics dashboards).
- Track: Business Analytics (BA), with System Management elements (inventory and reservations).
- Full PRD: `docs/CARabao_ WebDev Final Proj.md`.
- `docs/TEAM.md` records a 4-person group (confirmed allowed). Never reduce the group below 3 or skip the defined roles.

## Run, Verify, Database

- Requires Node >= 20 and npm (`package-lock.json` is committed). `npm install` once.
- `npm run dev` starts the API **and** the site from one origin. Entrypoint is `server/server.js`.
- Port comes from `.env` (`PORT`); code default is `5000`, `.env.example` uses `4000`. Check the boot log rather than assuming.
- Open the site through Express (`http://localhost:<PORT>/index.html`), not VS Code Live Server. `public/js/api.js` calls relative `/api`, and sessions are same-origin cookies.
- Verification order: `npm run check` → `npm run smoke` (or just `npm test`, which runs both).
- There is no linter, formatter, typecheck, or unit-test framework. `check` runs `node --check` on every shipped JS file and needs no database.
- `npm run smoke` needs a reachable database and the standard seed (6 cars; `admin@kabuyo.ph / Admin123!`, `buyer@kabuyo.ph / Buyer123!`). It boots its own app on an ephemeral port (do not start `npm run dev` first), writes and cleans up its own rows, and will fail against arbitrary data. Use a scratch database, not the shared one.
- `npm run db:seed` is safe: it only inserts when `cars` is empty. `npm run db:reset` is **owner only** and drops the shared database. `npm run db:seed -- --force` (owner only) wipes rows. `npm run db:views` replaces the analytics views only.
- `.env` lives at the repo root and is required. Boot fails fast listing missing values. Required: `DB_HOST`, `DB_USER`, `DB_NAME`, `JWT_SECRET` (>= 32 chars). `.env.example` documents TiDB Cloud TLS and the local MySQL 8 fallback.
- CI always runs `npm ci` + `npm run check`; the smoke job is skipped when DB secrets are absent. A local `npm run check` pass is the minimum bar.

## Architecture

- CommonJS, no build/bundler/transpile step. `server/app.js` exports the Express app (the smoke suite imports it); `server/server.js` pings the DB, listens, then starts the expiry sweeper. Express also serves `public/` and uploaded files at `/uploads`.
- Request path: `server/routes/` → `server/models/` → `server/config/db.js`. Use `ok()` / `fail()` or throw `AppError` inside `asyncHandler`; do not hand-roll `res.json` envelopes.
- API envelope is `{ ok: true, data }` or `{ ok: false, error: { code, message, fields? } }`. Validation errors put per-field messages in `fields`.
- Auth is a JWT in the httpOnly `kabuyo_token` cookie, not a Bearer header. `attachUser` runs on every request; use `requireAuth` / `requireRole('admin')`. The cookie is `secure` only when `NODE_ENV=production`.
- Business numbers live in `server/config/env.js` (48-hour hold, 2% deposit, 6.5% commission). Do not hardcode them in routes or pages. `server/utils/expire.js` is the only authority on hold expiry.
- Database is MySQL 8 / TiDB. `db/schema.sql` has 11 tables + 5 analytics views; `db/seed.sql` has the demo data. Admin "delete" hides a car (`status = 'hidden'`); it never hard-deletes.
- Frontend is plain HTML + classic scripts (IIFEs, no ES modules). Each page loads `css/styles.css`, then its own `css/<page>.css`. Page scripts load `js/api.js` before their own file and call `KabuyoApi.*`; bare `fetch('/api/...')` is forbidden.
- Page context comes from query strings (`?carId=`, `?ref=`). Reservations are server-owned, not kept in `localStorage` (only the sell form caches a draft there).
- `docs/API.md` is the endpoint contract: update it before changing request/response shapes. `docs/TEAM.md` is the source of truth for file ownership. `BACKEND_PROGRESS.md` tracks progress/gaps but can lag the working tree; `README.md` predates the backend.

## Working Rules

- Always ask for confirmation before editing, deleting, or creating files, or running commands that change state.
- Do not ship a front-end-only solution; the Node/Express backend is required.
- Do not ship non-responsive layouts.
- Pages are 1:1 with the Figma design. Preserve the visual result when touching them; do not redesign. The `figma-parity` / `pixel-perfect-figma` skills apply.
- Prefer incremental, non-breaking changes; preserve existing working functionality.

## Git & Branch Workflow (mandatory)

`docs/TEAM.md` is the source of truth for who owns which files. Read it before changing anything.

- `main` and `dev` are **owner-only**. Never commit or push to them. Work on a `feat/`, `fix/`, or `chore/` branch and open a pull request into `dev`.
- Never run `git push --force`, `git reset --hard`, `git clean -fd`, `git branch -D`, or `git add .`.
- Never commit `.env*`, `node_modules/`, logs, build output, or any file over 5 MB.
- One task = one branch = one pull request. Do not bundle unrelated work.
- Only touch the files listed in the task. Shared files (`server/app.js`, `package.json`, `public/css/styles.css`, `public/js/main.js`, `docs/**`, `.github/**`) belong to the owner — ask first.
- New page styling or scripting goes in a new per-page file (`public/css/<page>.css`, `public/js/<page>.js`), never in the shared files.
- In a merge conflict, only resolve files you own. Otherwise stop and report it.

### The `/git` helper is pre-approved

The `team-git` skill (run as `/git`) may run its normal non-destructive steps without asking each time: status, fetch, `pull --ff-only`, switch, create branch, add explicit paths, commit, rebase your own branch, and push your own branch. It must still ask before anything destructive (force push, reset, clean, deleting branches or remote refs).
