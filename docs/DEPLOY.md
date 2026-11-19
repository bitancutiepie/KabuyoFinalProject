# Deploying KaBuyo (free tier)

One Express service serves both `/api` and `frontend/`. That is deliberate: the
session is an httpOnly cookie and every page calls a relative `/api`, so the
site and API must share one origin. Never split them across two hosts.

| Piece | Service | Free allowance |
| --- | --- | --- |
| App | Render, Docker, `free` plan | 750 instance-hours/mo, 512 MB / 0.1 CPU, sleeps after 15 min idle |
| Database | TiDB Cloud Starter, MySQL compatible | 5 GiB rows + 50M request units per month |
| TLS | Render managed certificate | automatic |

No credit card is required for either.

## 1. Database (once)

1. Create a **TiDB Cloud Starter** instance, MySQL compatible, region closest
   to your users.
2. Set a root password and copy the connect dialog's host, port (`4000`), user
   and password.
3. From the repo root, with `DB_*` in `.env` pointed at the hosted instance:

   ```bash
   npm run db:seed      # inserts the demo data only when `cars` is empty
   npm run db:views     # recreates the five analytics views
   ```

   `db:reset` is owner-only and wipes the database — never run it against the
   hosted instance.

Confirm the connection before touching Render:

```bash
node -e "require('./server/config/db').ping().then(r=>console.log(r))"
```

## 2. App

1. Render Dashboard → **New → Blueprint** → select this repository.
2. Render reads `render.yaml` and prompts for the values marked `sync: false`:
   `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `JWT_SECRET`, `CORS_ORIGIN`.
   - `JWT_SECRET`: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`
   - `CORS_ORIGIN`: the URL Render shows after the first deploy
     (`https://<name>.onrender.com`). Update it once if the name changes.
3. Apply. The first build runs `npm ci --omit=dev` inside the image.
4. Open `https://<app>.onrender.com/api/health` — expect
   `{"ok":true,...,"database":{"reachable":true}}`.

Deploys follow the `branch:` in `render.yaml` (`dev`). Switching releases to
`main` is a one-line change once the flow settles.

## 3. Verify after every deploy

| Check | Expected |
| --- | --- |
| `/api/health` | `ok: true`, `database.reachable: true`, `tls: true` |
| `/index.html` | landing page, no mixed-content warnings |
| Sign in as `admin@kabuyo.ph` | dashboard renders KPIs and charts |
| Reserve a car, then reload | the hold persists (server-owned, not `localStorage`) |
| `/css/styles.css` response headers | `Cache-Control: public, max-age=3600` |
| repeat `/assets/*` request | `Cache-Control: public, max-age=2592000, immutable` |

`npm run check` must stay green locally before merging; `npm run smoke` needs a
database and should be run against a scratch instance, not the shared one.

## 4. Known limitations on the free plan

- **Uploads are ephemeral.** `server/uploads/` lives inside the container. Every
  redeploy or host-initiated restart discards seller photos and OR/CR PDFs.
  Remedy, when it matters: introduce a `StoragePort` with `disk` (local) and
  S3-compatible (`r2`, `b2`) adapters, selected by an env var. The upload
  middleware is already isolated behind `server/middleware/upload.js`.
- **The service sleeps** after 15 minutes without traffic. The first request
  afterwards waits ~60 s. This does **not** break the 48-hour hold: the reserve
  path expires stale holds inside its own transaction, so the sweeper in
  `server/utils/expire.js` is a clean-up job, not a correctness dependency.
- **Bandwidth is 5 GB/month.** `frontend/` is ~39 MB, dominated by MP4 hero
  backgrounds. Assets are cached for 30 days via the `/assets` mount; move the
  videos to object storage or a CDN if the quota gets close.
- **One instance only.** Rate limiting is in-memory per process, which is
  correct for a single instance and would need a shared store if scaled.

Keep it warm for a demo (optional): a free `cron-job.org` job hitting
`/api/health` every 10 minutes keeps it awake and still fits 750 hours/month.

## 5. Rollback

Render keeps the two previous deploys: **Manual Deploy → Rollback**. Because
the app is stateless apart from the database and uploads, rolling back code is
safe; schema changes are the only thing that needs `database/schema/schema.sql` rerun.

## 6. Storage of secrets

`.env` is gitignored and never copied into the image (`.dockerignore`). Hosted
values live only in Render's environment panel. Rotating `JWT_SECRET` signs
every session out — expected, not a bug.
