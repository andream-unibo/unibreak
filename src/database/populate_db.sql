USE bar_universitario;

-- 1. Users
-- the hashed passowrd is "1234"
INSERT INTO user (first_name, last_name, university_email, password, role, account_balance, profile_image_path) VALUES
('Marco', 'Rossi', 'mario.rossi@studio.unibo.it', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'student', 25.50, '/img/profiles/marco.jpg'),
('Giulia', 'Bianchi', 'giulia.bianchi@studio.unibo.it', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'student', 12.00, '/img/profiles/giulia.jpg'),
('Luca', 'Verdi', 'luca.verdi@unibo.it', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'professor', 50.00, NULL);

-- 2. Managers
INSERT INTO manager (name, credentials) VALUES
('Bar Centrale - Mario', 'admin_mario_hashed'),
('Bar Centrale - Anna', 'admin_anna_hashed');

-- 3. Events
INSERT INTO event (code, active, created_at, user_id) VALUES
('LAUREA2026', TRUE, '2026-12-10 10:00:00', 1),
('SEMINARIO01', FALSE, '2026-11-05 14:30:00', 3);

-- 4. Top-ups
INSERT INTO top_up (amount, created_at, user_id) VALUES
(20.00, '2026-12-18 09:15:00', 1),
(15.00, '2026-12-19 11:00:00', 2),
(50.00, '2026-12-15 08:45:00', 3);

-- 5. Categories
INSERT INTO category (name) VALUES
('Caffetteria'),
('Colazione'),
('Pranzo'),
('Bevande Fredde');

-- 6. Products
INSERT INTO product (name, base_price, available_quantity, new_until, image_path, manager_id) VALUES
('Caffè Espresso', 1.10, 200, NULL, '/img/products/caffe.jpg', 1),
('Cappuccino', 1.50, 150, NULL, '/img/products/cappuccino.jpg', 1),
('Brioche al Pistacchio', 1.60, 40, CURDATE() + INTERVAL 30 DAY, '/img/products/brioche-pistacchio.jpg', 1),
('Piadina Squacquerone e Rucola', 5.50, 30, NULL, '/img/products/piadina.jpg', 2),
('Acqua Naturale 50cl', 1.00, 120, NULL, '/img/products/acqua.jpg', 2);

-- 7. Product - Category (N:M)
INSERT INTO product_category (product_id, category_id) VALUES
(1, 1),
(2, 1),
(2, 2),
(3, 2),
(4, 3),
(5, 4);

-- 8. Discounts
INSERT INTO discount (percentage, start_date, end_date, product_id, manager_id) VALUES
(20.00, '2026-12-01', '2026-12-31', 3, 1),
(10.00, '2026-12-15', '2027-01-15', 4, 2);

-- 9. Menus
INSERT INTO menu (name, menu_price) VALUES
('Menu Colazione', 2.60),
('Menu Pranzo Rapido', 6.00);

-- 10. Menu - Product (N:M)
INSERT INTO menu_product (menu_id, product_id) VALUES
(1, 2),
(1, 3),
(2, 4),
(2, 5);

-- 11. Cards (Catalog)
INSERT INTO card (name, description, price, stamp_count, image_path) VALUES
('Tessera Caffè 10', 'Prepagata da 10 caffè espresso', 10.00, 10, '/img/cards/caffe.png'),
('Tessera Colazioni 5', 'Prepagata per 5 colazioni complete (cappuccino + brioche)', 12.00, 5, '/img/cards/colazione.png');

-- 11b. Card - Product (N:M)
INSERT INTO card_product (card_id, product_id) VALUES
(1, 1),
(2, 2),
(2, 3);

-- 12. Purchased Cards
INSERT INTO purchased_card (remaining_stamps, purchased_at, user_id, card_id) VALUES
(8, '2026-12-01 08:30:00', 1, 1),
(4, '2026-12-10 09:00:00', 2, 2);

-- 13. Orders
INSERT INTO `order` (ordered_at, pickup_time, pickup_name, table_number, takeaway, payment_method, status, type, total_price, user_id, event_code, purchased_card_id, ready_manager_id, delivered_manager_id) VALUES
('2026-12-20 08:15:00', '08:25:00', 'Marco', NULL, TRUE, 'app_balance', 'delivered', 'app', 2.60, 1, NULL, NULL, 1, 2),
('2026-12-20 10:30:00', '10:35:00', 'Giulia', 4, FALSE, 'card', 'delivered', 'from_card', 0.00, 2, NULL, 2, 2, 2),
('2026-12-20 12:45:00', '13:00:00', 'Invitato Laurea', NULL, FALSE, 'event', 'preparing', 'app', 6.00, NULL, 'LAUREA2026', NULL, NULL, NULL);

-- 14. Order - Product (N:M)
INSERT INTO order_product (order_id, product_id, qty) VALUES
(2, 2, 1),
(2, 3, 1);

-- 15. Order - Menu (N:M)
INSERT INTO order_menu (order_id, menu_id, qty) VALUES
(1, 1, 1),
(3, 2, 1);

-- 16. Refills
INSERT INTO refill (quantity, created_at, manager_id, product_id) VALUES
(100, '2026-12-26 07:30:00', 1, 1),
(20,  '2026-12-26 08:00:00', 1, 3),
(15,  '2026-12-27 07:45:00', 2, 4),
(60,  '2026-12-27 08:10:00', 2, 5);
