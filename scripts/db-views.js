/**
 * Apply the Phase 3 analytics change to a database that already exists.
 *
 * `npm run db:reset` would do this too, but it destroys the shared data. This
 * only replaces one view, which is safe to run against the live TiDB instance.
 */
const db = require('../backend/src/shared/infrastructure/persistence/mysql/pool.js');

const VIEWS = [
  {
    name: 'v_sales_by_month',
    sql: `
CREATE OR REPLACE VIEW v_sales_by_month AS
SELECT
  DATE_FORMAT(r.updated_at, '%Y-%m')  AS month,
  COUNT(*)                            AS deals,
  COALESCE(SUM(c.price), 0)           AS revenue
FROM reservations r
JOIN cars c ON c.id = r.car_id
WHERE r.status = 'completed'
GROUP BY DATE_FORMAT(r.updated_at, '%Y-%m')
`,
  },
  {
    name: 'v_top_brands',
    sql: `
CREATE OR REPLACE VIEW v_top_brands AS
SELECT
  brand,
  COUNT(*)                                              AS listings,
  SUM(CASE WHEN status = 'available' THEN 1 ELSE 0 END) AS available,
  COALESCE(AVG(price), 0)                               AS avg_price,
  COALESCE(MIN(price), 0)                               AS min_price,
  COALESCE(MAX(price), 0)                               AS max_price
FROM cars
WHERE status <> 'hidden'
GROUP BY brand
`,
  },
  {
    name: 'v_price_bands',
    sql: `
CREATE OR REPLACE VIEW v_price_bands AS
SELECT
  CASE
    WHEN price <  500000 THEN 'Under 500k'
    WHEN price < 1000000 THEN '500k - 1M'
    WHEN price < 2000000 THEN '1M - 2M'
    WHEN price < 3000000 THEN '2M - 3M'
    ELSE '3M+'
  END AS band,
  COUNT(*) AS listings
FROM cars
WHERE status <> 'hidden'
GROUP BY band
`,
  },
];

async function main() {
  for (const view of VIEWS) {
    await db.query(view.sql);
    console.log(`✔ ${view.name} replaced`);
  }
  const rows = await db.query('SELECT * FROM v_sales_by_month');
  console.log(
    'v_sales_by_month rows now:',
    rows.length ? JSON.stringify(rows) : '(none yet — no completed sales)'
  );
  await db.close();
}

main().catch(async (err) => {
  console.error('Could not update the view:', err.message);
  process.exit(1);
});
