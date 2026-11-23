/**
 * Apply the Phase 3 analytics change to a database that already exists.
 *
 * `npm run db:reset` would do this too, but it destroys the shared data. This
 * only replaces one view, which is safe to run against the live TiDB instance.
 */
const db = require('../backend/src/shared/infrastructure/persistence/mysql/pool.js');

const SQL = `
CREATE OR REPLACE VIEW v_sales_by_month AS
SELECT
  DATE_FORMAT(r.updated_at, '%Y-%m')  AS month,
  COUNT(*)                            AS deals,
  COALESCE(SUM(c.price), 0)           AS revenue
FROM reservations r
JOIN cars c ON c.id = r.car_id
WHERE r.status = 'completed'
GROUP BY DATE_FORMAT(r.updated_at, '%Y-%m')
`;

async function main() {
  await db.query(SQL);
  const rows = await db.query('SELECT * FROM v_sales_by_month');
  console.log(
    'v_sales_by_month replaced. Rows now:',
    rows.length ? JSON.stringify(rows) : '(none yet — no completed sales)'
  );
  await db.close();
}

main().catch(async (err) => {
  console.error('Could not update the view:', err.message);
  process.exit(1);
});
