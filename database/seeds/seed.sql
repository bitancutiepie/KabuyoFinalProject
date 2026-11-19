-- ══════════════════════════════════════════════════════════════════════════
-- KaBuyo — seed data
-- The six vehicles below are the real listings taken out of public/cars.html,
-- so the site looks identical the first time it reads from the API.
--
-- Accounts (bcrypt, 10 rounds):
--   admin@kabuyo.ph  / Admin123!   role: admin
--   buyer@kabuyo.ph  / Buyer123!   role: buyer
--   maria@example.com / Buyer123!  role: buyer
--
-- Explicit ids are used so images and reservations can reference them.
-- scripts/db-seed.js guards against re-seeding a non-empty database.
-- ══════════════════════════════════════════════════════════════════════════

-- ── users ────────────────────────────────────────────────────────────────
INSERT INTO users (id, full_name, email, phone, password_hash, role) VALUES
  (1, 'KaBuyo Admin', 'admin@kabuyo.ph', '+63 917 000 0001',
      '$2b$10$SCIQMS6mFndlJN9jM8sA7.67GmqS2.Gfjwr.QIuw5hWxpIB07SmrW', 'admin'),
  (2, 'Demo Buyer', 'buyer@kabuyo.ph', '+63 917 000 0002',
      '$2b$10$HkPFHudF31ZlSIpOBeX7AupwnWlN7DnRSBb4MzDaQmXOBXF1ZeGby', 'buyer'),
  (3, 'Maria Santos', 'maria@example.com', '+63 917 000 0003',
      '$2b$10$HkPFHudF31ZlSIpOBeX7AupwnWlN7DnRSBb4MzDaQmXOBXF1ZeGby', 'buyer');

-- ── cars ─────────────────────────────────────────────────────────────────
INSERT INTO cars
  (id, stock_no, brand, model, variant, model_year, price, mileage_km,
   transmission, fuel, body_type, condition_type, color, city_hub, assurance,
   status, badge_text, description)
VALUES
  (1, 'KBY-2021-0001', 'Isuzu', 'Sportivo X', '2.5 Ddi', 2021, 720000, 34812,
   'automatic', 'diesel', 'pickup', 'certified', 'Pearl White',
   'NCR Vault · Quezon City', '160-point', 'available', 'AVAILABLE · 160-PT PASS',
   'A 160-point certified pickup with documented service history, fresh from a single corporate fleet. Body and chassis inspected, undercarriage photographed and appraised.'),

  (2, 'KBY-2014-0002', 'Toyota', 'Innova', '2.5 D-4D E', 2014, 540000, 62490,
   'manual', 'diesel', 'mpv', 'used', 'Silver Metallic',
   'NCR Vault · Taguig', 'clean-title', 'available', 'AVAILABLE · SINGLE OWNER',
   'Single-owner family MPV with a clean title and complete registration. Diesel, manual, and mechanically sound with no recorded accident history.'),

  (3, 'KBY-2015-0003', 'Mitsubishi', 'Adventure', 'Super Sport', 2015, 435000, 78110,
   'manual', 'diesel', 'mpv', 'used', 'Arctic White',
   'Visayas · Cebu Hub', 'clean-title', 'available', 'AVAILABLE · CLEAN TITLE',
   'Workhorse AUV kept in the Visayas hub. Clean title, verified mileage, and a fresh timing and suspension service before listing.'),

  (4, 'KBY-2023-0004', 'Toyota', 'Fortuner', '2.8 GR-S', 2023, 2390000, 14210,
   'automatic', 'diesel', 'suv', 'certified', 'Attitude Black',
   'NCR Vault · Alabang', '160-point', 'reserved', 'RESERVED · 34H LEFT',
   'Flagship GR-S trim with adaptive suspension, full 160-point certification and factory warranty remaining. Currently under a 48-hour buyer hold.'),

  (5, 'KBY-2020-0005', 'Mitsubishi', 'Montero Sport', 'GT', 2020, 1420000, 41500,
   'automatic', 'diesel', 'suv', 'certified', 'Quartz Brown',
   'NCR Vault · Makati', '160-point', 'available', 'AVAILABLE · 160-PT PASS',
   'Seven-seat SUV with sunroof and 360-degree camera. Certified, fully documented, and available for immediate test drive in Makati.'),

  (6, 'KBY-2022-0006', 'Toyota', 'Vios', '1.5 G CVT', 2022, 760000, 19800,
   'automatic', 'gasoline', 'sedan', 'certified', 'Platinum White',
   'NCR Vault · Ortigas', '160-point', 'available', 'AVAILABLE · LOW MILEAGE',
   'Low-mileage sedan ideal for daily city driving. Certified with a clean history, complete casa records, and no paintwork reported.');

-- ── car_images ───────────────────────────────────────────────────────────
INSERT INTO car_images (car_id, url, sort_order, is_primary) VALUES
  (1, 'assets/cars/car_2021_Isuzu_Sportivo_X_2_5_Ddi_.png', 0, 1),
  (2, 'assets/cars/car_2014_Toyota_Innova_2_5_D_4D_E_.png', 0, 1),
  (3, 'assets/cars/car_2015_Mitsubishi_Adventure_Supe.png', 0, 1),
  (4, 'assets/cars/car_2023_Toyota_Fortuner_2_8_GR_S_.png', 0, 1),
  (5, 'assets/cars/car_2020_Mitsubishi_Montero_Sport_.png', 0, 1),
  (6, 'assets/cars/car_2022_Toyota_Vios_1_5_G_Philipp.png', 0, 1);

-- ── a live 48-hour hold on the Fortuner (car 4) ──────────────────────────
INSERT INTO reservations
  (id, ref_no, car_id, user_id, buyer_name, buyer_email, buyer_phone,
   contact_method, notes, deposit_amount, status, active_key, created_at, expires_at)
VALUES
  (1, 'KBY-R-DEMO01', 4, 2, 'Demo Buyer', 'buyer@kabuyo.ph', '+63 917 000 0002',
   'phone', 'Requesting an afternoon viewing at the Alabang hub.',
   119500.00, 'active', 1,
   DATE_SUB(NOW(), INTERVAL 14 HOUR), DATE_ADD(NOW(), INTERVAL 34 HOUR));

-- ── a completed hold, for the sales chart ────────────────────────────────
INSERT INTO reservations
  (id, ref_no, car_id, user_id, buyer_name, buyer_email, buyer_phone,
   contact_method, notes, deposit_amount, status, active_key, created_at, expires_at)
VALUES
  (2, 'KBY-R-DEMO02', 5, 3, 'Maria Santos', 'maria@example.com', '+63 917 000 0003',
   'email', 'Closed at the Makati hub.', 50000.00, 'completed', NULL,
   DATE_SUB(NOW(), INTERVAL 42 DAY), DATE_SUB(NOW(), INTERVAL 40 DAY));

-- ── transactions (feed v_sales_by_month) ─────────────────────────────────
INSERT INTO transactions
  (id, ref_no, receipt_no, reservation_id, user_id, amount, kind, status, paid_at)
VALUES
  (1, 'KBY-T-DEMO01', 'RCPT-0001', 2, 3, 50000.00, 'deposit', 'simulated_paid',
   DATE_SUB(NOW(), INTERVAL 42 DAY)),
  (2, 'KBY-T-DEMO02', 'RCPT-0002', 2, 3, 1370000.00, 'balance', 'simulated_paid',
   DATE_SUB(NOW(), INTERVAL 40 DAY)),
  (3, 'KBY-T-DEMO03', 'RCPT-0003', 1, 2, 119500.00, 'deposit', 'simulated_paid',
   DATE_SUB(NOW(), INTERVAL 14 HOUR));

-- ── inquiries ────────────────────────────────────────────────────────────
INSERT INTO inquiries
  (id, ref_no, user_id, car_id, name, email, phone, subject, message, type, status)
VALUES
  (1, 'KBY-Q-DEMO01', 2, 2, 'Demo Buyer', 'buyer@kabuyo.ph', '+63 917 000 0002',
   'Innova service history',
   'Does the 2014 Innova come with complete casa records, and is the timing belt already replaced?',
   'general', 'new'),
  (2, 'KBY-Q-DEMO02', NULL, 6, 'Ana Reyes', 'ana@example.com', '+63 918 555 0111',
   'Vios price negotiation',
   'Would the seller consider 720,000 cash for the 2022 Vios if we close this week?',
   'price_negotiation', 'replied');

-- ── test drives ──────────────────────────────────────────────────────────
INSERT INTO test_drives
  (id, ref_no, car_id, user_id, name, email, phone, preferred_date,
   preferred_time, location, notes, status)
VALUES
  (1, 'KBY-D-DEMO01', 5, 2, 'Demo Buyer', 'buyer@kabuyo.ph', '+63 917 000 0002',
   DATE_ADD(CURDATE(), INTERVAL 3 DAY), 'afternoon', 'NCR Vault · Makati',
   'Interested in the sunroof and camera system.', 'requested');

-- ── reviews ──────────────────────────────────────────────────────────────
INSERT INTO reviews (id, car_id, user_id, author_name, rating, body, status) VALUES
  (1, 1, 2, 'Demo Buyer', 5,
   'The 160-point report matched the truck exactly. Handover took under an hour.', 'published'),
  (2, 6, 3, 'Maria Santos', 4,
   'Clean unit, low mileage, and the paperwork was ready when I arrived.', 'published');

-- ── one consignment submission awaiting review ───────────────────────────
INSERT INTO sell_submissions
  (id, ref_no, user_id, brand, model, model_year, mileage_km, transmission,
   fuel, condition_text, accident_history, owners, service_records, known_issues,
   asking_price, commission_rate, commission_amount, net_payout,
   seller_name, seller_contact, seller_email, consent, status)
VALUES
  (1, 'KBY-S-DEMO01', 3, 'Honda', 'City', 2019, 52000, 'automatic',
   'gasoline', 'Good', 'None', 'First owner', 'Complete casa records',
   'Small scratch on the rear bumper.', 550000.00, 0.0650, 35750.00, 514250.00,
   'Maria Santos', '+63 917 000 0003', 'maria@example.com', 1, 'pending');
