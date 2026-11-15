# KaBuyo — Demo / Presentation Mode

## Quick start

1. Use a **scratch database**, not the shared one.
2. Set `.env` to point at the scratch DB.
3. Seed demo data:
   ```bash
   npm run db:seed
   ```
   (Safe: only inserts when `cars` is empty. The standard seed already includes cars, reservations, inquiries, test drives, reviews, sell submissions, and a completed sale for the charts.)
4. Start the app:
   ```bash
   npm run dev
   ```
5. Open `http://localhost:5000/admin/index.html` and sign in with `admin@kabuyo.ph / Admin123!`.

## Demo badge
The admin top bar shows a "Demo data" pill to signal seeded data to the audience.

## Resetting between runs
```bash
npm run db:seed -- --force   # owner only: wipes and reloads
```

## Safety
- Never run against the shared production database.
- Destructive actions (approve/cancel/delete) are live in demo mode — avoid clicking them during the presentation, or re-seed afterward.
