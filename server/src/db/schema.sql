-- Gold-Lock MySQL/XAMPP Schema

SET FOREIGN_KEY_CHECKS = 0;

-- Drop existing tables to allow clean recreation
DROP TABLE IF EXISTS account_requests;
DROP TABLE IF EXISTS live_trades;
DROP TABLE IF EXISTS demo_accounts;
DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS price_cache;
DROP TABLE IF EXISTS due_logs;
DROP TABLE IF EXISTS trades;
DROP TABLE IF EXISTS reservations;
DROP TABLE IF EXISTS physical_listings;
DROP TABLE IF EXISTS kyc_documents;
DROP TABLE IF EXISTS users;

SET FOREIGN_KEY_CHECKS = 1;

-- Users table
-- Core table storing all user accounts (admins, traders, partners)
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    phone VARCHAR(50),
    company_name VARCHAR(255),
    location VARCHAR(255),
    role ENUM('GUEST', 'TRADER', 'PARTNER', 'ADMIN') DEFAULT 'TRADER',
    kyc_status ENUM('NONE', 'PENDING', 'APPROVED', 'REJECTED') DEFAULT 'NONE',
    mt5_account_id VARCHAR(100),
    avatar_url VARCHAR(500),
    is_active BOOLEAN DEFAULT true,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- KYC Documents
CREATE TABLE kyc_documents (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    document_type VARCHAR(50) NOT NULL,
    file_url VARCHAR(500) NOT NULL,
    status ENUM('NONE', 'PENDING', 'APPROVED', 'REJECTED') DEFAULT 'PENDING',
    reviewer_id INT,
    review_notes TEXT,
    uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    reviewed_at DATETIME,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (reviewer_id) REFERENCES users(id)
);

-- Physical Gold Listings
CREATE TABLE physical_listings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    seller_id INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    purity DECIMAL(5,2) NOT NULL CHECK (purity > 0 AND purity <= 100),
    total_quantity_grams DECIMAL(12,2) NOT NULL CHECK (total_quantity_grams > 0),
    available_quantity_grams DECIMAL(12,2) NOT NULL CHECK (available_quantity_grams >= 0),
    premium_per_gram DECIMAL(10,2) NOT NULL DEFAULT 0,
    location VARCHAR(255),
    delivery_terms TEXT,
    status ENUM('ACTIVE', 'RESERVED', 'SOLD', 'CANCELLED') DEFAULT 'ACTIVE',
    images JSON,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (seller_id) REFERENCES users(id)
);

-- Reservations
CREATE TABLE reservations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    listing_id INT NOT NULL,
    buyer_id INT NOT NULL,
    seller_id INT NOT NULL,
    reserved_quantity_grams DECIMAL(12,2) NOT NULL CHECK (reserved_quantity_grams > 0),
    locked_spot_price DECIMAL(12,2),
    premium_per_gram DECIMAL(10,2),
    total_price DECIMAL(14,2),
    status ENUM('PENDING', 'APPROVED', 'COMPLETED', 'CANCELLED', 'EXPIRED') DEFAULT 'PENDING',
    notes TEXT,
    expires_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (listing_id) REFERENCES physical_listings(id) ON DELETE CASCADE,
    FOREIGN KEY (buyer_id) REFERENCES users(id),
    FOREIGN KEY (seller_id) REFERENCES users(id)
);

-- MT5 Trades (mirror of MetaTrader positions)
CREATE TABLE trades (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    mt5_ticket_id BIGINT,
    symbol VARCHAR(20) DEFAULT 'XAUUSD',
    side ENUM('BUY', 'SELL') NOT NULL,
    order_type ENUM('MARKET', 'LIMIT', 'STOP') NOT NULL,
    volume DECIMAL(10,2) NOT NULL,
    open_price DECIMAL(12,5),
    close_price DECIMAL(12,5),
    current_price DECIMAL(12,5),
    take_profit DECIMAL(12,5),
    stop_loss DECIMAL(12,5),
    pnl DECIMAL(14,2) DEFAULT 0,
    commission DECIMAL(10,2) DEFAULT 0,
    swap DECIMAL(10,2) DEFAULT 0,
    status ENUM('OPEN', 'CLOSED', 'CANCELLED') DEFAULT 'OPEN',
    opened_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    closed_at DATETIME,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Due/Transaction Logs
CREATE TABLE due_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    related_trade_id INT,
    related_reservation_id INT,
    amount DECIMAL(14,2) NOT NULL,
    currency VARCHAR(10) DEFAULT 'USD',
    description TEXT,
    is_credit BOOLEAN DEFAULT false,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (related_trade_id) REFERENCES trades(id) ON DELETE SET NULL,
    FOREIGN KEY (related_reservation_id) REFERENCES reservations(id) ON DELETE SET NULL
);

-- Price History Cache (for charting when MT5 is unavailable)
CREATE TABLE price_cache (
    id INT AUTO_INCREMENT PRIMARY KEY,
    symbol VARCHAR(20) DEFAULT 'XAUUSD',
    bid DECIMAL(12,5) NOT NULL,
    ask DECIMAL(12,5) NOT NULL,
    volume DECIMAL(14,2),
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Notifications
CREATE TABLE notifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(50) DEFAULT 'info',
    is_read BOOLEAN DEFAULT false,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Demo Accounts
CREATE TABLE demo_accounts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    mt5_login BIGINT NOT NULL,
    mt5_password VARCHAR(255) NOT NULL,
    server_name VARCHAR(100) DEFAULT 'MetaQuotes-Demo',
    balance DECIMAL(14,2) DEFAULT 10000.00,
    is_active BOOLEAN DEFAULT TRUE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Live Trades (MT5 Execution)
CREATE TABLE live_trades (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    demo_account_id INT NOT NULL,
    mt5_ticket BIGINT,
    symbol VARCHAR(20) DEFAULT 'XAUUSD',
    type ENUM('BUY', 'SELL') NOT NULL,
    volume DECIMAL(10,2) NOT NULL,
    open_price DECIMAL(12,5) NOT NULL,
    close_price DECIMAL(12,5),
    sl DECIMAL(12,5),
    tp DECIMAL(12,5),
    profit DECIMAL(14,2) DEFAULT 0,
    status ENUM('OPEN', 'CLOSED') DEFAULT 'OPEN',
    open_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    close_time DATETIME,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (demo_account_id) REFERENCES demo_accounts(id) ON DELETE CASCADE
);

-- Account Requests
CREATE TABLE account_requests (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    status ENUM('PENDING', 'APPROVED', 'REJECTED') DEFAULT 'PENDING',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Indexes
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_listings_seller ON physical_listings(seller_id);
CREATE INDEX idx_listings_status ON physical_listings(status);
CREATE INDEX idx_reservations_buyer ON reservations(buyer_id);
CREATE INDEX idx_reservations_listing ON reservations(listing_id);
CREATE INDEX idx_trades_user ON trades(user_id);
CREATE INDEX idx_trades_status ON trades(status);
CREATE INDEX idx_due_logs_user ON due_logs(user_id);
CREATE INDEX idx_price_cache_timestamp ON price_cache(timestamp DESC);
CREATE INDEX idx_notifications_user ON notifications(user_id, is_read);
CREATE INDEX idx_demo_user ON demo_accounts(user_id);
CREATE INDEX idx_trades_live_user_status ON live_trades(user_id, status);
CREATE INDEX idx_trades_mt5_ticket ON live_trades(mt5_ticket);
CREATE INDEX idx_requests_user ON account_requests(user_id);

-- ==========================================
-- SEED DATA
-- ==========================================

-- 1. Seed Users
INSERT INTO users (email, password_hash, first_name, last_name, role, kyc_status, company_name) VALUES
('admin@goldlock.com', '$2a$12$DtoB4VuvH9gN9nhO6WlyQu4cmMPKOEPMIQ7Zy/22j7Ru5BFY1VzP2', 'Admin', 'GoldLock', 'ADMIN', 'APPROVED', 'GoldLock Admin'),
('trader@goldlock.com', '$2a$12$DtoB4VuvH9gN9nhO6WlyQu4cmMPKOEPMIQ7Zy/22j7Ru5BFY1VzP2', 'John', 'Trader', 'TRADER', 'APPROVED', NULL),
('supplier@goldlock.com', '$2a$12$DtoB4VuvH9gN9nhO6WlyQu4cmMPKOEPMIQ7Zy/22j7Ru5BFY1VzP2', 'Gold', 'Supplier', 'PARTNER', 'APPROVED', 'Supplier LLC');

-- 2. Seed Physical Listings
INSERT INTO physical_listings (seller_id, title, description, purity, total_quantity_grams, available_quantity_grams, premium_per_gram, location) VALUES
((SELECT id FROM users WHERE email = 'supplier@goldlock.com'), '1kg PAMP Suisse Gold Bar', 'Brand new 1kg cast bar with assay certificate', 99.99, 1000.00, 1000.00, 2.50, 'Zurich Vault'),
((SELECT id FROM users WHERE email = 'supplier@goldlock.com'), '100g Valcambi Gold Bar', 'Minted 100g gold bar', 99.99, 500.00, 500.00, 3.00, 'Dubai Vault');

-- 3. Seed Reservations
INSERT INTO reservations (listing_id, buyer_id, seller_id, reserved_quantity_grams, locked_spot_price, premium_per_gram, total_price, status) VALUES
(
    (SELECT id FROM physical_listings WHERE title = '1kg PAMP Suisse Gold Bar'), 
    (SELECT id FROM users WHERE email = 'trader@goldlock.com'), 
    (SELECT id FROM users WHERE email = 'supplier@goldlock.com'), 
    100.00, 
    65.20, 
    2.50, 
    6770.00, 
    'PENDING'
);
