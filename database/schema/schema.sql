-- ══════════════════════════════════════════════════════════════════════════
-- KaBuyo — schema
-- MySQL 8 / TiDB Cloud Starter compatible.
--
-- Rules that shaped this file:
--   * Every table declares COLLATE=utf8mb4_general_ci explicitly. The TiDB
--     server default is utf8mb4_bin (case sensitive), which would let
--     "Juan@mail.com" and "juan@mail.com" become two accounts.
--   * No generated columns and no JSON columns — portable between local
--     MySQL 8 and the hosted endpoint.
--   * One active hold per car is enforced by UNIQUE (car_id, active_key)
--     where active_key is 1 while active and NULL otherwise. MySQL and TiDB
--     both allow many NULLs in a unique index, so the constraint is exact.
--   * Statements are separated by ";" at end of line so scripts/db-reset.js
--     can execute them one by one.
-- ══════════════════════════════════════════════════════════════════════════

-- ── users ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id             BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  full_name      VARCHAR(120)    NOT NULL,
  email          VARCHAR(190)    NOT NULL,
  phone          VARCHAR(32)     DEFAULT NULL,
  password_hash  VARCHAR(100)    NOT NULL,
  role           ENUM('buyer','admin') NOT NULL DEFAULT 'buyer',
  is_active      TINYINT(1)      NOT NULL DEFAULT 1,
  last_login_at  DATETIME        DEFAULT NULL,
  created_at     DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ── cars ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS cars (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  stock_no        VARCHAR(24)     NOT NULL,
  brand           VARCHAR(60)     NOT NULL,
  model           VARCHAR(80)     NOT NULL,
  variant         VARCHAR(80)     DEFAULT NULL,
  model_year      SMALLINT UNSIGNED NOT NULL,
  price           DECIMAL(12,2)   NOT NULL,
  mileage_km      INT UNSIGNED    NOT NULL DEFAULT 0,
  transmission    ENUM('automatic','manual') NOT NULL DEFAULT 'automatic',
  fuel            ENUM('gasoline','diesel','hybrid','electric') NOT NULL DEFAULT 'gasoline',
  body_type       ENUM('sedan','suv','hatchback','pickup','mpv','van','coupe','wagon') NOT NULL,
  condition_type  ENUM('used','certified') NOT NULL DEFAULT 'used',
  color           VARCHAR(32)     DEFAULT NULL,
  city_hub        VARCHAR(80)     DEFAULT NULL,
  assurance       ENUM('160-point','clean-title','none') NOT NULL DEFAULT 'none',
  status          ENUM('available','reserved','sold','hidden') NOT NULL DEFAULT 'available',
  badge_text      VARCHAR(48)     DEFAULT NULL,
  description     TEXT,
  created_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_cars_stock_no (stock_no),
  KEY idx_cars_brand (brand),
  KEY idx_cars_body_type (body_type),
  KEY idx_cars_fuel (fuel),
  KEY idx_cars_transmission (transmission),
  KEY idx_cars_price (price),
  KEY idx_cars_model_year (model_year),
  KEY idx_cars_status (status),
  KEY idx_cars_assurance (assurance)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ── car_images ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS car_images (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  car_id      BIGINT UNSIGNED NOT NULL,
  url         VARCHAR(255)    NOT NULL,
  sort_order  TINYINT UNSIGNED NOT NULL DEFAULT 0,
  is_primary  TINYINT(1)      NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_car_images_car (car_id, sort_order),
  CONSTRAINT fk_car_images_car FOREIGN KEY (car_id) REFERENCES cars (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ── reservations ─────────────────────────────────────────────────────────
-- active_key: 1 while the hold is active, NULL once it ends. The unique
-- index below then makes a second active hold on the same car impossible.
CREATE TABLE IF NOT EXISTS reservations (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  ref_no          VARCHAR(24)     NOT NULL,
  car_id          BIGINT UNSIGNED NOT NULL,
  user_id         BIGINT UNSIGNED DEFAULT NULL,
  buyer_name      VARCHAR(120)    NOT NULL,
  buyer_email     VARCHAR(190)    NOT NULL,
  buyer_phone     VARCHAR(32)     NOT NULL,
  contact_method  ENUM('phone','whatsapp','email') NOT NULL DEFAULT 'phone',
  notes           TEXT,
  deposit_amount  DECIMAL(12,2)   NOT NULL DEFAULT 0,
  status          ENUM('active','completed','cancelled','expired') NOT NULL DEFAULT 'active',
  active_key      TINYINT         DEFAULT NULL,
  created_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at      DATETIME        NOT NULL,
  updated_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_reservations_ref_no (ref_no),
  UNIQUE KEY uq_reservations_active_car (car_id, active_key),
  KEY idx_reservations_user (user_id),
  KEY idx_reservations_status_expires (status, expires_at),
  CONSTRAINT fk_reservations_car FOREIGN KEY (car_id) REFERENCES cars (id),
  CONSTRAINT fk_reservations_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ── sell_submissions ─────────────────────────────────────────────────────
-- Field names mirror the sell form payload so the front end can post its
-- FormData almost verbatim.
CREATE TABLE IF NOT EXISTS sell_submissions (
  id                  BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  ref_no              VARCHAR(24)     NOT NULL,
  user_id             BIGINT UNSIGNED DEFAULT NULL,
  brand               VARCHAR(60)     NOT NULL,
  brand_other         VARCHAR(60)     DEFAULT NULL,
  model               VARCHAR(80)     NOT NULL,
  model_other         VARCHAR(80)     DEFAULT NULL,
  model_year          SMALLINT UNSIGNED NOT NULL,
  mileage_km          INT UNSIGNED    DEFAULT NULL,
  transmission        VARCHAR(40)     DEFAULT NULL,
  transmission_other  VARCHAR(40)     DEFAULT NULL,
  fuel                VARCHAR(40)     DEFAULT NULL,
  fuel_other          VARCHAR(40)     DEFAULT NULL,
  body_type           VARCHAR(40)     DEFAULT NULL,
  seating_capacity    VARCHAR(16)     DEFAULT NULL,
  condition_text      VARCHAR(60)     DEFAULT NULL,
  accident_history    VARCHAR(120)    DEFAULT NULL,
  owners              VARCHAR(40)     DEFAULT NULL,
  service_records     VARCHAR(120)    DEFAULT NULL,
  known_issues        TEXT,
  asking_price        DECIMAL(12,2)   NOT NULL,
  commission_rate     DECIMAL(5,4)    NOT NULL DEFAULT 0.0650,
  commission_amount   DECIMAL(12,2)   NOT NULL,
  net_payout          DECIMAL(12,2)   NOT NULL,
  seller_name         VARCHAR(120)    NOT NULL,
  seller_contact      VARCHAR(32)     NOT NULL,
  seller_email        VARCHAR(190)    NOT NULL,
  consent             TINYINT(1)      NOT NULL DEFAULT 0,
  status              ENUM('pending','inspection','verified','rejected','listed') NOT NULL DEFAULT 'pending',
  admin_notes         TEXT,
  created_at          DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at          DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_sell_ref_no (ref_no),
  KEY idx_sell_user (user_id),
  KEY idx_sell_status (status),
  KEY idx_sell_created (created_at),
  CONSTRAINT fk_sell_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ── sell_photos ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS sell_photos (
  id             BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  submission_id  BIGINT UNSIGNED NOT NULL,
  file_path      VARCHAR(255)    NOT NULL,
  shot_type      VARCHAR(40)     DEFAULT NULL,
  mime_type      VARCHAR(80)     DEFAULT NULL,
  size_bytes     INT UNSIGNED    DEFAULT NULL,
  created_at     DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_sell_photos_submission (submission_id),
  CONSTRAINT fk_sell_photos_submission FOREIGN KEY (submission_id) REFERENCES sell_submissions (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ── inquiries ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS inquiries (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  ref_no      VARCHAR(24)     NOT NULL,
  user_id     BIGINT UNSIGNED DEFAULT NULL,
  car_id      BIGINT UNSIGNED DEFAULT NULL,
  name        VARCHAR(120)    NOT NULL,
  email       VARCHAR(190)    NOT NULL,
  phone       VARCHAR(32)     DEFAULT NULL,
  subject     VARCHAR(160)    DEFAULT NULL,
  message     TEXT            NOT NULL,
  type        ENUM('general','price_negotiation','test_drive') NOT NULL DEFAULT 'general',
  status      ENUM('new','replied','closed') NOT NULL DEFAULT 'new',
  created_at  DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_inquiries_ref_no (ref_no),
  KEY idx_inquiries_status (status),
  KEY idx_inquiries_car (car_id),
  KEY idx_inquiries_user (user_id),
  CONSTRAINT fk_inquiries_car FOREIGN KEY (car_id) REFERENCES cars (id) ON DELETE SET NULL,
  CONSTRAINT fk_inquiries_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ── test_drives ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS test_drives (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  ref_no          VARCHAR(24)     NOT NULL,
  car_id          BIGINT UNSIGNED DEFAULT NULL,
  user_id         BIGINT UNSIGNED DEFAULT NULL,
  name            VARCHAR(120)    NOT NULL,
  email           VARCHAR(190)    NOT NULL,
  phone           VARCHAR(32)     NOT NULL,
  preferred_date  DATE            DEFAULT NULL,
  preferred_time  VARCHAR(24)     DEFAULT NULL,
  location        VARCHAR(160)    DEFAULT NULL,
  notes           TEXT,
  status          ENUM('requested','confirmed','completed','cancelled') NOT NULL DEFAULT 'requested',
  created_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_test_drives_ref_no (ref_no),
  KEY idx_test_drives_status (status),
  KEY idx_test_drives_date (preferred_date),
  CONSTRAINT fk_test_drives_car FOREIGN KEY (car_id) REFERENCES cars (id) ON DELETE SET NULL,
  CONSTRAINT fk_test_drives_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ── reviews ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS reviews (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  car_id      BIGINT UNSIGNED NOT NULL,
  user_id     BIGINT UNSIGNED DEFAULT NULL,
  author_name VARCHAR(120)    NOT NULL,
  rating      TINYINT UNSIGNED NOT NULL,
  body        TEXT,
  status      ENUM('pending','published','hidden') NOT NULL DEFAULT 'pending',
  created_at  DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_reviews_car_status (car_id, status),
  CONSTRAINT fk_reviews_car FOREIGN KEY (car_id) REFERENCES cars (id) ON DELETE CASCADE,
  CONSTRAINT fk_reviews_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ── transactions ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS transactions (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  ref_no          VARCHAR(24)     NOT NULL,
  receipt_no      VARCHAR(24)     DEFAULT NULL,
  reservation_id  BIGINT UNSIGNED DEFAULT NULL,
  user_id         BIGINT UNSIGNED DEFAULT NULL,
  amount          DECIMAL(12,2)   NOT NULL,
  kind            ENUM('deposit','balance') NOT NULL DEFAULT 'deposit',
  status          ENUM('simulated_paid','void') NOT NULL DEFAULT 'simulated_paid',
  paid_at         DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_transactions_ref_no (ref_no),
  KEY idx_transactions_paid_at (paid_at),
  KEY idx_transactions_reservation (reservation_id),
  CONSTRAINT fk_transactions_reservation FOREIGN KEY (reservation_id) REFERENCES reservations (id) ON DELETE SET NULL,
  CONSTRAINT fk_transactions_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ── audit_log ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS audit_log (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id     BIGINT UNSIGNED DEFAULT NULL,
  action      VARCHAR(60)     NOT NULL,
  entity      VARCHAR(60)     NOT NULL,
  entity_id   BIGINT UNSIGNED DEFAULT NULL,
  detail      TEXT,
  created_at  DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_audit_created (created_at),
  KEY idx_audit_entity (entity, entity_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;


-- ══════════════════════════════════════════════════════════════════════════
-- Analytics views — the dashboard reads these, so each chart is one query.
-- ══════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE VIEW v_inventory_status AS
SELECT
  status,
  COUNT(*)                     AS listings,
  COALESCE(SUM(price), 0)      AS stock_value,
  COALESCE(AVG(price), 0)      AS avg_price
FROM cars
GROUP BY status;

CREATE OR REPLACE VIEW v_top_brands AS
SELECT
  brand,
  COUNT(*)                                        AS listings,
  SUM(CASE WHEN status = 'available' THEN 1 ELSE 0 END) AS available,
  COALESCE(AVG(price), 0)                         AS avg_price,
  COALESCE(MIN(price), 0)                         AS min_price,
  COALESCE(MAX(price), 0)                         AS max_price
FROM cars
WHERE status <> 'hidden'
GROUP BY brand;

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
GROUP BY band;

-- Revenue is counted from completed reservations, not from the transactions
-- ledger: a reservation produces one deposit row and the deposit is voided if
-- the hold lapses, so summing transactions would report money that was never
-- banked. A completed sale is worth the full vehicle price.
CREATE OR REPLACE VIEW v_sales_by_month AS
SELECT
  DATE_FORMAT(r.updated_at, '%Y-%m')  AS month,
  COUNT(*)                            AS deals,
  COALESCE(SUM(c.price), 0)           AS revenue
FROM reservations r
JOIN cars c ON c.id = r.car_id
WHERE r.status = 'completed'
GROUP BY DATE_FORMAT(r.updated_at, '%Y-%m');

CREATE OR REPLACE VIEW v_funnel AS
SELECT
  (SELECT COUNT(*) FROM cars WHERE status <> 'hidden')                AS inventory_listed,
  (SELECT COUNT(*) FROM inquiries)                                    AS inquiries,
  (SELECT COUNT(*) FROM test_drives)                                  AS test_drives,
  (SELECT COUNT(*) FROM reservations)                                 AS reservations,
  (SELECT COUNT(*) FROM reservations WHERE status = 'completed')       AS completed_sales,
  (SELECT COUNT(*) FROM sell_submissions)                             AS seller_submissions;
