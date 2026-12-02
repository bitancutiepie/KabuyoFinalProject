-- ══════════════════════════════════════════════════════════════════════════
-- KaBuyo — seed data
-- Includes active vehicle listings (IDs 1-6) and historical sold units (IDs 7-9)
-- providing a realistic, multi-month analytics trend for demo presentations.
--
-- Accounts (bcrypt, 10 rounds):
--   admin@kabuyo.ph  / Admin123!   role: admin
--   buyer@kabuyo.ph  / Buyer123!   role: buyer
--   maria@example.com / Buyer123!  role: buyer
--   carlos@example.com / Buyer123! role: buyer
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
      '$2b$10$HkPFHudF31ZlSIpOBeX7AupwnWlN7DnRSBb4MzDaQmXOBXF1ZeGby', 'buyer'),
  (4, 'Carlos Dalisay', 'carlos@example.com', '+63 917 000 0004',
      '$2b$10$HkPFHudF31ZlSIpOBeX7AupwnWlN7DnRSBb4MzDaQmXOBXF1ZeGby', 'buyer');

-- ── cars ─────────────────────────────────────────────────────────────────
INSERT INTO cars
  (id, stock_no, brand, model, variant, model_year, price, mileage_km,
   transmission, fuel, body_type, condition_type, color, city_hub, assurance,
   status, badge_text, description)
VALUES
  (1, 'KBY-2021-0001', 'Isuzu', 'Sportivo X', '2.5 Ddi', 2021, 720000, 34812,
   'automatic', 'diesel', 'pickup', 'certified', 'Pearl White',
   'CJM Auto Garage · Sta. Teresita, Batangas', '160-point', 'available', 'AVAILABLE · 160-PT PASS',
   'A 160-point certified pickup with documented service history, fresh from a single corporate fleet. Body and chassis inspected, undercarriage photographed and appraised.'),

  (2, 'KBY-2014-0002', 'Toyota', 'Innova', '2.5 D-4D E', 2014, 540000, 62490,
   'manual', 'diesel', 'mpv', 'used', 'Silver Metallic',
   'CJM Auto Garage · Sta. Teresita, Batangas', 'clean-title', 'available', 'AVAILABLE · SINGLE OWNER',
   'Single-owner family MPV with a clean title and complete registration. Diesel, manual, and mechanically sound with no recorded accident history.'),

  (3, 'KBY-2015-0003', 'Mitsubishi', 'Adventure', 'Super Sport', 2015, 435000, 78110,
   'manual', 'diesel', 'mpv', 'used', 'Arctic White',
   'CJM Auto Garage · Sta. Teresita, Batangas', 'clean-title', 'available', 'AVAILABLE · CLEAN TITLE',
   'Workhorse AUV kept at CJM Auto Garage · Sta. Teresita, Batangas. Clean title, verified mileage, and a fresh timing and suspension service before listing.'),

  (4, 'KBY-2023-0004', 'Toyota', 'Fortuner', '2.8 GR-S', 2023, 2390000, 14210,
   'automatic', 'diesel', 'suv', 'certified', 'Attitude Black',
   'CJM Auto Garage · Sta. Teresita, Batangas', '160-point', 'reserved', 'RESERVED · 34H LEFT',
   'Flagship GR-S trim with adaptive suspension, full 160-point certification and factory warranty remaining. Currently under a 48-hour buyer hold.'),

  (5, 'KBY-2020-0005', 'Mitsubishi', 'Montero Sport', 'GT', 2020, 1420000, 41500,
   'automatic', 'diesel', 'suv', 'certified', 'Quartz Brown',
   'CJM Auto Garage · Sta. Teresita, Batangas', '160-point', 'available', 'AVAILABLE · 160-PT PASS',
   'Seven-seat SUV with sunroof and 360-degree camera. Certified, fully documented, and available for immediate test drive in Sta. Teresita, Batangas.'),

  (6, 'KBY-2022-0006', 'Toyota', 'Vios', '1.5 G CVT', 2022, 760000, 19800,
   'automatic', 'gasoline', 'sedan', 'certified', 'Platinum White',
   'CJM Auto Garage · Sta. Teresita, Batangas', '160-point', 'available', 'AVAILABLE · LOW MILEAGE',
   'Low-mileage sedan ideal for daily city driving. Certified with a clean history, complete casa records, and no paintwork reported.'),

  -- Historical sold vehicles (power multi-month sales analytics)
  (7, 'KBY-2021-0007', 'Honda', 'Civic', '1.5 RS Turbo', 2021, 1180000, 28400,
   'automatic', 'gasoline', 'sedan', 'certified', 'Rallye Red',
   'CJM Auto Garage · Sta. Teresita, Batangas', '160-point', 'sold', 'SOLD · CERTIFIED',
   'Single owner RS Turbo model with complete casa documentation, retailed through consignment and closed with escrow.'),

  (8, 'KBY-2019-0008', 'Ford', 'Everest', '2.0 Bi-Turbo Titanium', 2019, 1250000, 49200,
   'automatic', 'diesel', 'suv', 'certified', 'Diffused Silver',
   'CJM Auto Garage · Sta. Teresita, Batangas', '160-point', 'sold', 'SOLD · 160-PT PASS',
   'Top of the line 4x2 Titanium with panoramic moonroof and leather interior. Successfully delivered to customer.'),

  (9, 'KBY-2020-0009', 'Toyota', 'Hilux', '2.8 Conquest 4x4', 2020, 1380000, 43100,
   'automatic', 'diesel', 'pickup', 'certified', 'Emotional Red',
   'CJM Auto Garage · Sta. Teresita, Batangas', '160-point', 'sold', 'SOLD · 160-PT PASS',
   'Flagship Conquest 4x4 with bedliner and off-road package. Delivered with 160-point certification pass.');

-- ── car_images ───────────────────────────────────────────────────────────
INSERT INTO car_images (car_id, url, sort_order, is_primary) VALUES
  (1, 'assets/cars/car_2021_Isuzu_Sportivo_X_2_5_Ddi_.png', 0, 1),
  (2, 'assets/cars/car_2014_Toyota_Innova_2_5_D_4D_E_.png', 0, 1),
  (3, 'assets/cars/car_2015_Mitsubishi_Adventure_Supe.png', 0, 1),
  (4, 'assets/cars/car_2023_Toyota_Fortuner_2_8_GR_S_.png', 0, 1),
  (5, 'assets/cars/car_2020_Mitsubishi_Montero_Sport_.png', 0, 1),
  (6, 'assets/cars/car_2022_Toyota_Vios_1_5_G_Philipp.png', 0, 1),
  (7, 'assets/cars/car_2021_Honda_Civic_1_5_RS_Turbo.png', 0, 1),
  (8, 'assets/cars/car_2019_Ford_Everest_2_0_Bi_Turbo.png', 0, 1),
  (9, 'assets/cars/car_2020_Toyota_Hilux_2_8_Conquest.png', 0, 1);

-- ── a live 48-hour hold on the Fortuner (car 4) ──────────────────────────
INSERT INTO reservations
  (id, ref_no, car_id, user_id, buyer_name, buyer_email, buyer_phone,
   contact_method, notes, deposit_amount, status, active_key, created_at, expires_at, updated_at)
VALUES
  (1, 'KBY-R-DEMO01', 4, 2, 'Demo Buyer', 'buyer@kabuyo.ph', '+63 917 000 0002',
   'phone', 'Requesting an afternoon viewing at CJM Auto Garage · Sta. Teresita, Batangas.',
   47800.00, 'active', 1,
   DATE_SUB(NOW(), INTERVAL 14 HOUR), DATE_ADD(NOW(), INTERVAL 34 HOUR), NOW());

-- ── completed holds for multi-month sales analytics ──────────────────────
INSERT INTO reservations
  (id, ref_no, car_id, user_id, buyer_name, buyer_email, buyer_phone,
   contact_method, notes, deposit_amount, status, active_key, created_at, expires_at, updated_at)
VALUES
  (2, 'KBY-R-DEMO02', 5, 3, 'Maria Santos', 'maria@example.com', '+63 917 000 0003',
   'email', 'Closed at CJM Auto Garage · Sta. Teresita, Batangas.', 28400.00, 'completed', NULL,
   DATE_SUB(NOW(), INTERVAL 8 DAY), DATE_SUB(NOW(), INTERVAL 6 DAY), DATE_SUB(NOW(), INTERVAL 6 DAY)),

  (3, 'KBY-R-DEMO03', 7, 4, 'Carlos Dalisay', 'carlos@example.com', '+63 917 000 0004',
   'phone', 'Closed at CJM Auto Garage · Sta. Teresita, Batangas.', 23600.00, 'completed', NULL,
   DATE_SUB(NOW(), INTERVAL 95 DAY), DATE_SUB(NOW(), INTERVAL 93 DAY), DATE_SUB(NOW(), INTERVAL 93 DAY)),

  (4, 'KBY-R-DEMO04', 8, 2, 'Demo Buyer', 'buyer@kabuyo.ph', '+63 917 000 0002',
   'email', 'Closed at CJM Auto Garage · Sta. Teresita, Batangas with full payment.', 25000.00, 'completed', NULL,
   DATE_SUB(NOW(), INTERVAL 62 DAY), DATE_SUB(NOW(), INTERVAL 60 DAY), DATE_SUB(NOW(), INTERVAL 60 DAY)),

  (5, 'KBY-R-DEMO05', 9, 3, 'Maria Santos', 'maria@example.com', '+63 917 000 0003',
   'phone', 'Closed at CJM Auto Garage · Sta. Teresita, Batangas.', 27600.00, 'completed', NULL,
   DATE_SUB(NOW(), INTERVAL 32 DAY), DATE_SUB(NOW(), INTERVAL 30 DAY), DATE_SUB(NOW(), INTERVAL 30 DAY));

-- ── transactions (feed revenue & payments) ───────────────────────────────
INSERT INTO transactions
  (id, ref_no, receipt_no, reservation_id, user_id, amount, kind, status, paid_at)
VALUES
  (1, 'KBY-T-DEMO01', 'RCPT-0001', 2, 3, 28400.00, 'deposit', 'simulated_paid', DATE_SUB(NOW(), INTERVAL 8 DAY)),
  (2, 'KBY-T-DEMO02', 'RCPT-0002', 2, 3, 1391600.00, 'balance', 'simulated_paid', DATE_SUB(NOW(), INTERVAL 6 DAY)),
  (3, 'KBY-T-DEMO03', 'RCPT-0003', 1, 2, 47800.00, 'deposit', 'simulated_paid', DATE_SUB(NOW(), INTERVAL 14 HOUR)),
  (4, 'KBY-T-DEMO04', 'RCPT-0004', 3, 4, 23600.00, 'deposit', 'simulated_paid', DATE_SUB(NOW(), INTERVAL 95 DAY)),
  (5, 'KBY-T-DEMO05', 'RCPT-0005', 3, 4, 1156400.00, 'balance', 'simulated_paid', DATE_SUB(NOW(), INTERVAL 93 DAY)),
  (6, 'KBY-T-DEMO06', 'RCPT-0006', 4, 2, 25000.00, 'deposit', 'simulated_paid', DATE_SUB(NOW(), INTERVAL 62 DAY)),
  (7, 'KBY-T-DEMO07', 'RCPT-0007', 4, 2, 1225000.00, 'balance', 'simulated_paid', DATE_SUB(NOW(), INTERVAL 60 DAY)),
  (8, 'KBY-T-DEMO08', 'RCPT-0008', 5, 3, 27600.00, 'deposit', 'simulated_paid', DATE_SUB(NOW(), INTERVAL 32 DAY)),
  (9, 'KBY-T-DEMO09', 'RCPT-0009', 5, 3, 1352400.00, 'balance', 'simulated_paid', DATE_SUB(NOW(), INTERVAL 30 DAY));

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
   'price_negotiation', 'replied'),

  (3, 'KBY-Q-DEMO03', 4, 4, 'Carlos Dalisay', 'carlos@example.com', '+63 917 000 0004',
   'Fortuner GR-S 36-month financing calculation',
   'Can you provide the loan amortization schedule with a 30% downpayment on a 3-year bank term?',
   'general', 'new'),

  (4, 'KBY-Q-DEMO04', 3, 5, 'Maria Santos', 'maria@example.com', '+63 917 000 0003',
   'Trade-in valuation for 2018 Altis',
   'Interested in upgrading to the Montero Sport GT. Can I trade in my 2018 Toyota Corolla Altis 1.6V with 42,000km?',
   'price_negotiation', 'replied'),

  (5, 'KBY-Q-DEMO05', NULL, 1, 'Mark David', 'mark.david@example.com', '+63 919 444 8822',
   'Isuzu Sportivo 160-Point inspection document request',
   'Could you email a copy of the undercarriage photographs and brake rotor thickness readings?',
   'general', 'closed');

-- ── test drives ──────────────────────────────────────────────────────────
INSERT INTO test_drives
  (id, ref_no, car_id, user_id, name, email, phone, preferred_date,
   preferred_time, location, notes, status)
VALUES
  (1, 'KBY-D-DEMO01', 5, 2, 'Demo Buyer', 'buyer@kabuyo.ph', '+63 917 000 0002',
   DATE_ADD(CURDATE(), INTERVAL 3 DAY), 'afternoon', 'CJM Auto Garage · Sta. Teresita, Batangas',
   'Interested in testing the sunroof, leather upholstery, and 360-degree camera system.', 'requested'),

  (2, 'KBY-D-DEMO02', 4, 4, 'Carlos Dalisay', 'carlos@example.com', '+63 917 000 0004',
   DATE_ADD(CURDATE(), INTERVAL 1 DAY), 'afternoon', 'CJM Auto Garage · Sta. Teresita, Batangas',
   'Confirmed viewing slot. Buyer bringing mechanic for adaptive suspension inspection.', 'confirmed'),

  (3, 'KBY-D-DEMO03', 6, 3, 'Maria Santos', 'maria@example.com', '+63 917 000 0003',
   DATE_SUB(CURDATE(), INTERVAL 2 DAY), 'morning', 'CJM Auto Garage · Sta. Teresita, Batangas',
   'Test drive completed around Sta. Teresita, Batangas. Customer pleased with fuel efficiency.', 'completed'),

  (4, 'KBY-D-DEMO04', 1, 2, 'Demo Buyer', 'buyer@kabuyo.ph', '+63 917 000 0002',
   DATE_ADD(CURDATE(), INTERVAL 5 DAY), 'morning', 'CJM Auto Garage · Sta. Teresita, Batangas',
   'Customer wishes to test highway acceleration around Sta. Teresita, Batangas.', 'requested');

-- ── reviews ──────────────────────────────────────────────────────────────
INSERT INTO reviews (id, car_id, user_id, author_name, rating, body, status) VALUES
  (1, 1, 2, 'Demo Buyer', 5,
   'The 160-point report matched the truck exactly. Handover took under an hour.', 'published'),
  (2, 6, 3, 'Maria Santos', 4,
   'Clean unit, low mileage, and the paperwork was ready when I arrived.', 'published'),
  (3, 4, 4, 'Carlos Dalisay', 5,
   'The Sta. Teresita, Batangas garage staff were knowledgeable and transparent with the GR-S inspection checklist.', 'published'),
  (4, 5, 2, 'Demo Buyer', 5,
   'Fast appraisal and seamless bank financing assistance from the KaBuyo team.', 'published');

-- ── consignment submissions ──────────────────────────────────────────────
INSERT INTO sell_submissions
  (id, ref_no, user_id, brand, model, model_year, mileage_km, transmission,
   fuel, condition_text, accident_history, owners, service_records, known_issues,
   asking_price, commission_rate, commission_amount, net_payout,
   seller_name, seller_contact, seller_email, consent, status, admin_notes)
VALUES
  (1, 'KBY-S-DEMO01', 3, 'Honda', 'City', 2019, 52000, 'automatic',
   'gasoline', 'Good', 'None', 'First owner', 'Complete casa records',
   'Small scratch on the rear bumper.', 550000.00, 0.0650, 35750.00, 514250.00,
   'Maria Santos', '+63 917 000 0003', 'maria@example.com', 1, 'pending',
   NULL),

  (2, 'KBY-S-DEMO02', 4, 'Nissan', 'Navara', 2021, 38000, 'automatic',
   'diesel', 'Excellent', 'None', 'Single owner', 'Casa maintained every 5,000km',
   'None reported.', 1120000.00, 0.0650, 72800.00, 1047200.00,
   'Carlos Dalisay', '+63 917 000 0004', 'carlos@example.com', 1, 'inspection',
   'Scheduled for 160-point mechanical check at CJM Auto Garage · Sta. Teresita, Batangas.'),

  (3, 'KBY-S-DEMO03', 2, 'Mazda', '3', 2020, 24000, 'automatic',
   'gasoline', 'Like New', 'None', 'First owner', 'Complete dealership booklet',
   'Minor wheel curb rash.', 820000.00, 0.0650, 53300.00, 766700.00,
   'Demo Buyer', '+63 917 000 0002', 'buyer@kabuyo.ph', 1, 'verified',
   'Title verified clean with LTO, valuation approved by lead appraiser.'),

  (4, 'KBY-S-DEMO04', NULL, 'Hyundai', 'Accent', 2015, 118000, 'manual',
   'diesel', 'Fair', 'Minor fender bender in 2018', 'Second owner', 'Partial records',
   'A/C needs freon recharge.', 290000.00, 0.0650, 18850.00, 271150.00,
   'Ramon Bautista', '+63 920 111 2233', 'ramon.b@example.com', 1, 'rejected',
   'Exceeds maximum allowable mileage for retail certified consignment program.');
