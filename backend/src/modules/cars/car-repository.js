/**
 * Car queries. All filtering, sorting and paging happens in SQL — the browser
 * never receives more rows than it asked for.
 */
const db = require('../../shared/infrastructure/persistence/mysql/pool.js');
const L = require('../../shared/presentation/labels.js');

const BASE_SELECT = `
  SELECT c.*,
         ci.url       AS primary_image,
         r.expires_at AS hold_expires_at
  FROM cars c
  LEFT JOIN car_images  ci ON ci.car_id = c.id AND ci.is_primary = 1
  LEFT JOIN reservations r ON r.car_id  = c.id AND r.status = 'active'
`;

const SORTS = {
  newest: "CASE c.status WHEN 'available' THEN 1 WHEN 'reserved' THEN 2 ELSE 3 END, c.created_at DESC, c.id DESC",
  'price-asc': 'c.price ASC',
  'price-desc': 'c.price DESC',
  'year-desc': 'c.model_year DESC',
  'year-asc': 'c.model_year ASC',
  'mileage-asc': 'c.mileage_km ASC',
};

const FILTERABLE_ENUMS = {
  body: { column: 'c.body_type', map: L.BODY },
  fuel: { column: 'c.fuel', map: L.FUEL },
  transmission: { column: 'c.transmission', map: L.TRANSMISSION },
  assurance: { column: 'c.assurance', map: L.ASSURANCE },
};

function toCar(row) {
  const price = Number(row.price);
  const hold = row.hold_expires_at
    ? {
        expiresAt: new Date(row.hold_expires_at).toISOString(),
        hoursLeft: L.hoursLeft(row.hold_expires_at),
      }
    : null;

  return {
    id: Number(row.id),
    stockNo: row.stock_no,
    brand: row.brand,
    model: row.model,
    variant: row.variant,
    title: [row.model_year, row.model, row.variant].filter(Boolean).join(' '),
    year: Number(row.model_year),
    price,
    priceLabel: L.peso(price),
    monthlyEstimate: L.monthlyEstimate(price),
    mileageKm: Number(row.mileage_km),
    mileageLabel: L.mileage(row.mileage_km),
    transmission: row.transmission,
    transmissionLabel: L.TRANSMISSION[row.transmission] || row.transmission,
    fuel: row.fuel,
    fuelLabel: L.FUEL[row.fuel] || row.fuel,
    bodyType: row.body_type,
    bodyLabel: L.BODY[row.body_type] || row.body_type,
    conditionType: row.condition_type,
    color: row.color,
    cityHub: row.city_hub,
    assurance: row.assurance,
    assuranceLabel: L.ASSURANCE[row.assurance] || row.assurance,
    status: row.status,
    statusLabel: L.STATUS[row.status] || row.status,
    badgeText: row.badge_text,
    description: row.description,
    primaryImage: row.primary_image || null,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : null,
    hold,
  };
}

function buildWhere(filters) {
  const where = ["c.status <> 'hidden'"];
  const params = [];

  if (filters.status) {
    where.push('c.status = ?');
    params.push(filters.status);
  }
  if (filters.brand) {
    where.push('c.brand = ?');
    params.push(filters.brand);
  }

  for (const [key, def] of Object.entries(FILTERABLE_ENUMS)) {
    if (!filters[key]) continue;
    const value = L.toEnum(def.map, filters[key]);
    if (!value) continue; // unknown value: ignore rather than error
    where.push(`${def.column} = ?`);
    params.push(value);
  }

  if (filters.minPrice !== null && filters.minPrice !== undefined) {
    where.push('c.price >= ?');
    params.push(filters.minPrice);
  }
  if (filters.maxPrice !== null && filters.maxPrice !== undefined) {
    where.push('c.price <= ?');
    params.push(filters.maxPrice);
  }
  if (filters.yearFrom !== null && filters.yearFrom !== undefined) {
    where.push('c.model_year >= ?');
    params.push(filters.yearFrom);
  }
  if (filters.yearTo !== null && filters.yearTo !== undefined) {
    where.push('c.model_year <= ?');
    params.push(filters.yearTo);
  }

  if (filters.q) {
    const pattern = `%${filters.q}%`;
    where.push('(c.brand LIKE ? OR c.model LIKE ? OR c.variant LIKE ? OR c.city_hub LIKE ?)');
    params.push(pattern, pattern, pattern, pattern);
  }

  return { clause: `WHERE ${where.join(' AND ')}`, params };
}

const FACETS_TTL_MS = 30 * 1000;
let facetsCache = { value: null, expiresAt: 0 };

function invalidateFacetsCache() {
  facetsCache = { value: null, expiresAt: 0 };
}

async function list(filters = {}) {
  const page = Math.max(1, Number(filters.page) || 1);
  const limit = Math.min(60, Math.max(1, Number(filters.limit) || 12));
  const offset = (page - 1) * limit;
  const orderBy = SORTS[filters.sort] || SORTS.newest;

  const { clause, params } = buildWhere(filters);

  const [[{ total }], rows] = await Promise.all([
    db.query(`SELECT COUNT(*) AS total FROM cars c ${clause}`, params),
    db.query(`${BASE_SELECT} ${clause} ORDER BY ${orderBy} LIMIT ? OFFSET ?`, [
      ...params,
      limit,
      offset,
    ]),
  ]);

  return {
    items: rows.map(toCar),
    page,
    limit,
    total: Number(total),
    totalPages: Math.max(1, Math.ceil(Number(total) / limit)),
  };
}

async function facets() {
  if (facetsCache.value && Date.now() < facetsCache.expiresAt) {
    return facetsCache.value;
  }

  // Run in two small batches of <= 4 queries so a single request never saturates DB_POOL=5.
  const [brands, bodyTypes, fuels, transmissions] = await Promise.all([
    db.query(
      "SELECT brand AS value, COUNT(*) AS n FROM cars WHERE status <> 'hidden' GROUP BY brand ORDER BY n DESC, brand ASC"
    ),
    db.query(
      "SELECT body_type AS value, COUNT(*) AS n FROM cars WHERE status <> 'hidden' GROUP BY body_type"
    ),
    db.query(
      "SELECT fuel AS value, COUNT(*) AS n FROM cars WHERE status <> 'hidden' GROUP BY fuel"
    ),
    db.query(
      "SELECT transmission AS value, COUNT(*) AS n FROM cars WHERE status <> 'hidden' GROUP BY transmission"
    ),
  ]);

  const [assurances, bands, summaryRows] = await Promise.all([
    db.query(
      "SELECT assurance AS value, COUNT(*) AS n FROM cars WHERE status <> 'hidden' GROUP BY assurance"
    ),
    db.query('SELECT band AS value, listings AS n FROM v_price_bands'),
    db.query(
      "SELECT COUNT(*) AS n, SUM(status = 'available') AS available, MIN(model_year) AS minYear, MAX(model_year) AS maxYear FROM cars WHERE status <> 'hidden'"
    ),
  ]);

  const summary = summaryRows[0] || {};
  const result = {
    total: Number(summary.n || 0),
    available: Number(summary.available || 0),
    brands: brands.map((r) => ({ value: r.value, label: r.value, count: Number(r.n) })),
    bodyTypes: bodyTypes.map((r) => ({
      value: r.value,
      label: L.BODY[r.value] || r.value,
      count: Number(r.n),
    })),
    fuels: fuels.map((r) => ({
      value: r.value,
      label: L.FUEL[r.value] || r.value,
      count: Number(r.n),
    })),
    transmissions: transmissions.map((r) => ({
      value: r.value,
      label: L.TRANSMISSION[r.value] || r.value,
      count: Number(r.n),
    })),
    assurances: assurances.map((r) => ({
      value: r.value,
      label: L.ASSURANCE[r.value] || r.value,
      count: Number(r.n),
    })),
    priceBands: bands.map((r) => ({ value: r.value, label: r.value, count: Number(r.n) })),
    years: { min: summary.minYear || null, max: summary.maxYear || null },
  };

  facetsCache = { value: result, expiresAt: Date.now() + FACETS_TTL_MS };
  return result;
}

async function byId(id) {
  const row = await db.one(`${BASE_SELECT} WHERE c.id = ? AND c.status <> 'hidden'`, [id]);
  if (!row) return null;

  const [images, [reviewStats]] = await Promise.all([
    db.query(
      'SELECT url, sort_order, is_primary FROM car_images WHERE car_id = ? ORDER BY sort_order ASC, id ASC',
      [id]
    ),
    db.query(
      "SELECT COUNT(*) AS count, COALESCE(AVG(rating), 0) AS avgRating FROM reviews WHERE car_id = ? AND status = 'published'",
      [id]
    ),
  ]);

  return {
    ...toCar(row),
    images: images.map((img) => ({ url: img.url, isPrimary: Boolean(img.is_primary) })),
    reviews: {
      count: Number(reviewStats.count),
      averageRating: Number(Number(reviewStats.avgRating).toFixed(1)),
    },
  };
}

async function byIds(ids) {
  if (!ids.length) return [];
  const rows = await db.query(`${BASE_SELECT} WHERE c.id IN (?) AND c.status <> 'hidden'`, [ids]);
  const byIdMap = new Map(rows.map((row) => [Number(row.id), toCar(row)]));
  // Preserve the order the caller asked for (matters on the compare page).
  return ids.map((id) => byIdMap.get(Number(id))).filter(Boolean);
}

module.exports = { list, facets, invalidateFacetsCache, byId, byIds, toCar };
