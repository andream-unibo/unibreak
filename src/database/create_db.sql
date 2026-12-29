CREATE DATABASE IF NOT EXISTS bar_universitario
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE bar_universitario;

-- ==================== MAIN ENTITIES ====================

CREATE TABLE user (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    first_name VARCHAR(50) NOT NULL,
    last_name VARCHAR(50) NOT NULL,
    university_email VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('student', 'professor') NOT NULL,
    account_balance DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    profile_image_path VARCHAR(255) DEFAULT NULL
);

CREATE TABLE manager (
    manager_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    credentials VARCHAR(255) NOT NULL UNIQUE
);

CREATE TABLE event (
    code VARCHAR(20) PRIMARY KEY,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    user_id INT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES user(user_id)
        ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE top_up (
    top_up_id INT AUTO_INCREMENT PRIMARY KEY,
    amount DECIMAL(10, 2) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    user_id INT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES user(user_id)
        ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE card (
    card_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    price DECIMAL(10, 2) NOT NULL,
    stamp_count INT NOT NULL,
    image_path VARCHAR(255) DEFAULT NULL
);

CREATE TABLE purchased_card (
    purchased_card_id INT AUTO_INCREMENT PRIMARY KEY,
    remaining_stamps INT NOT NULL,
    purchased_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    user_id INT NOT NULL,
    card_id INT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES user(user_id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    FOREIGN KEY (card_id) REFERENCES card(card_id)
        ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE `order` (
    order_id INT AUTO_INCREMENT PRIMARY KEY,
    ordered_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    pickup_time TIME NOT NULL,
    pickup_name VARCHAR(100) NOT NULL,
    table_number INT DEFAULT NULL,
    takeaway BOOLEAN NOT NULL DEFAULT FALSE,
    payment_method VARCHAR(50) NOT NULL,
    status ENUM('preparing', 'ready', 'delivered') NOT NULL DEFAULT 'preparing',
    type ENUM('app', 'from_card') NOT NULL,
    total_price DECIMAL(10, 2) DEFAULT NULL,
    user_id INT DEFAULT NULL,
    event_code VARCHAR(20) DEFAULT NULL,
    purchased_card_id INT DEFAULT NULL,
    ready_manager_id INT DEFAULT NULL,
    delivered_manager_id INT DEFAULT NULL,
    FOREIGN KEY (user_id) REFERENCES user(user_id)
        ON DELETE SET NULL ON UPDATE CASCADE,
    FOREIGN KEY (event_code) REFERENCES event(code)
        ON DELETE SET NULL ON UPDATE CASCADE,
    FOREIGN KEY (purchased_card_id) REFERENCES purchased_card(purchased_card_id)
        ON DELETE SET NULL ON UPDATE CASCADE,
    FOREIGN KEY (ready_manager_id) REFERENCES manager(manager_id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    FOREIGN KEY (delivered_manager_id) REFERENCES manager(manager_id)
        ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE product (
    product_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    base_price DECIMAL(8, 2) NOT NULL,
    available_quantity INT NOT NULL DEFAULT 0,
    new_until DATE DEFAULT NULL,
    image_path VARCHAR(255) DEFAULT NULL,
    manager_id INT NOT NULL,
    FOREIGN KEY (manager_id) REFERENCES manager(manager_id)
        ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE refill (
    refill_id INT AUTO_INCREMENT PRIMARY KEY,
    quantity INT NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    manager_id INT NOT NULL,
    product_id INT NOT NULL,
    FOREIGN KEY (manager_id) REFERENCES manager(manager_id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    FOREIGN KEY (product_id) REFERENCES product(product_id)
        ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE category (
    category_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE discount (
    discount_id INT AUTO_INCREMENT PRIMARY KEY,
    percentage DECIMAL(5, 2) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    product_id INT NOT NULL,
    manager_id INT NOT NULL,
    FOREIGN KEY (product_id) REFERENCES product(product_id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (manager_id) REFERENCES manager(manager_id)
        ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE menu (
    menu_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    menu_price DECIMAL(8, 2) NOT NULL
);

-- ==================== JUNCTION TABLES (N:M) ====================

CREATE TABLE order_product (
    order_id INT NOT NULL,
    product_id INT NOT NULL,
    qty INT NOT NULL DEFAULT 1,
    PRIMARY KEY (order_id, product_id),
    FOREIGN KEY (order_id) REFERENCES `order`(order_id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (product_id) REFERENCES product(product_id)
        ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE order_menu (
    order_id INT NOT NULL,
    menu_id INT NOT NULL,
    qty INT NOT NULL DEFAULT 1,
    PRIMARY KEY (order_id, menu_id),
    FOREIGN KEY (order_id) REFERENCES `order`(order_id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (menu_id) REFERENCES menu(menu_id)
        ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE menu_product (
    menu_id INT NOT NULL,
    product_id INT NOT NULL,
    PRIMARY KEY (menu_id, product_id),
    FOREIGN KEY (menu_id) REFERENCES menu(menu_id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (product_id) REFERENCES product(product_id)
        ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE product_category (
    product_id INT NOT NULL,
    category_id INT NOT NULL,
    PRIMARY KEY (product_id, category_id),
    FOREIGN KEY (product_id) REFERENCES product(product_id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (category_id) REFERENCES category(category_id)
        ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE card_product (
    card_id INT NOT NULL,
    product_id INT NOT NULL,
    PRIMARY KEY (card_id, product_id),
    FOREIGN KEY (card_id) REFERENCES card(card_id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (product_id) REFERENCES product(product_id)
        ON DELETE RESTRICT ON UPDATE CASCADE
);
