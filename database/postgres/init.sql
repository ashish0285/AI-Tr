-- ============================================================
-- E-Commerce Platform - PostgreSQL Schema
-- ============================================================

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- USERS & AUTH
-- ============================================================
CREATE TYPE user_role AS ENUM ('admin', 'seller', 'buyer');

CREATE TABLE IF NOT EXISTS users (
    id              SERIAL PRIMARY KEY,
    name            VARCHAR(100)  NOT NULL,
    email           VARCHAR(255)  NOT NULL UNIQUE,
    password_hash   VARCHAR(255)  NOT NULL,
    role            user_role     NOT NULL DEFAULT 'buyer',
    is_active       BOOLEAN       NOT NULL DEFAULT TRUE,
    email_verified  BOOLEAN       NOT NULL DEFAULT FALSE,
    phone           VARCHAR(20),
    avatar_url      TEXT,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_email    ON users(email);
CREATE INDEX idx_users_role     ON users(role);
CREATE INDEX idx_users_active   ON users(is_active);

-- ============================================================
-- ADDRESSES
-- ============================================================
CREATE TABLE IF NOT EXISTS addresses (
    id          SERIAL PRIMARY KEY,
    user_id     INTEGER       NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    label       VARCHAR(50)   NOT NULL DEFAULT 'home',
    street      VARCHAR(255)  NOT NULL,
    city        VARCHAR(100)  NOT NULL,
    state       VARCHAR(100)  NOT NULL,
    zip_code    VARCHAR(20)   NOT NULL,
    country     VARCHAR(100)  NOT NULL DEFAULT 'US',
    is_default  BOOLEAN       NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_addresses_user ON addresses(user_id);

-- ============================================================
-- CATEGORIES
-- ============================================================
CREATE TABLE IF NOT EXISTS categories (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(100) NOT NULL UNIQUE,
    slug        VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    parent_id   INTEGER REFERENCES categories(id) ON DELETE SET NULL,
    image_url   TEXT,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Seed top-level categories
INSERT INTO categories (name, slug, description) VALUES
    ('Electronics',     'electronics',      'Phones, laptops, gadgets'),
    ('Clothing',        'clothing',         'Fashion for all'),
    ('Home & Kitchen',  'home-kitchen',     'Furniture, appliances, decor'),
    ('Books',           'books',            'Fiction, non-fiction, education'),
    ('Sports',          'sports',           'Equipment and sportswear'),
    ('Beauty',          'beauty',           'Skincare, makeup, hair'),
    ('Toys & Games',    'toys-games',       'For kids and kids at heart'),
    ('Grocery',         'grocery',          'Food and pantry essentials')
ON CONFLICT (slug) DO NOTHING;

-- ============================================================
-- PRODUCTS
-- ============================================================
CREATE TABLE IF NOT EXISTS products (
    id              SERIAL PRIMARY KEY,
    seller_id       INTEGER         NOT NULL REFERENCES users(id),
    category_id     INTEGER         NOT NULL REFERENCES categories(id),
    name            VARCHAR(255)    NOT NULL,
    slug            VARCHAR(255)    NOT NULL UNIQUE,
    description     TEXT,
    price           DECIMAL(10,2)   NOT NULL CHECK (price >= 0),
    compare_price   DECIMAL(10,2),
    stock           INTEGER         NOT NULL DEFAULT 0 CHECK (stock >= 0),
    sku             VARCHAR(100)    UNIQUE,
    images          JSONB           NOT NULL DEFAULT '[]',
    is_active       BOOLEAN         NOT NULL DEFAULT TRUE,
    rating_avg      DECIMAL(3,2)    NOT NULL DEFAULT 0,
    rating_count    INTEGER         NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_products_seller      ON products(seller_id);
CREATE INDEX idx_products_category    ON products(category_id);
CREATE INDEX idx_products_active      ON products(is_active);
CREATE INDEX idx_products_price       ON products(price);
CREATE INDEX idx_products_rating      ON products(rating_avg DESC);
CREATE INDEX idx_products_name_search ON products USING gin(to_tsvector('english', name));

-- ============================================================
-- REVIEWS
-- ============================================================
CREATE TABLE IF NOT EXISTS reviews (
    id          SERIAL PRIMARY KEY,
    product_id  INTEGER     NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    user_id     INTEGER     NOT NULL REFERENCES users(id),
    rating      SMALLINT    NOT NULL CHECK (rating BETWEEN 1 AND 5),
    title       VARCHAR(255),
    body        TEXT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (product_id, user_id)  -- one review per product per user
);

CREATE INDEX idx_reviews_product ON reviews(product_id);

-- Auto-update product rating on review insert/update/delete
CREATE OR REPLACE FUNCTION update_product_rating()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE products
    SET
        rating_avg   = (SELECT COALESCE(AVG(rating), 0) FROM reviews WHERE product_id = COALESCE(NEW.product_id, OLD.product_id)),
        rating_count = (SELECT COUNT(*) FROM reviews WHERE product_id = COALESCE(NEW.product_id, OLD.product_id)),
        updated_at   = NOW()
    WHERE id = COALESCE(NEW.product_id, OLD.product_id);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_update_product_rating
AFTER INSERT OR UPDATE OR DELETE ON reviews
FOR EACH ROW EXECUTE FUNCTION update_product_rating();

-- ============================================================
-- ORDERS
-- ============================================================
CREATE TYPE order_status AS ENUM ('pending','confirmed','processing','shipped','delivered','cancelled','refunded');
CREATE TYPE payment_status AS ENUM ('unpaid','paid','refunded');

CREATE TABLE IF NOT EXISTS orders (
    id                  SERIAL PRIMARY KEY,
    buyer_id            INTEGER         NOT NULL REFERENCES users(id),
    status              order_status    NOT NULL DEFAULT 'pending',
    total_amount        DECIMAL(10,2)   NOT NULL CHECK (total_amount >= 0),
    shipping_address    JSONB           NOT NULL,
    payment_status      payment_status  NOT NULL DEFAULT 'unpaid',
    tracking_number     VARCHAR(100),
    notes               TEXT,
    created_at          TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_orders_buyer   ON orders(buyer_id);
CREATE INDEX idx_orders_status  ON orders(status);
CREATE INDEX idx_orders_created ON orders(created_at DESC);

-- ============================================================
-- ORDER ITEMS
-- ============================================================
CREATE TABLE IF NOT EXISTS order_items (
    id                SERIAL PRIMARY KEY,
    order_id          INTEGER         NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id        INTEGER         NOT NULL REFERENCES products(id),
    seller_id         INTEGER         NOT NULL REFERENCES users(id),
    quantity          INTEGER         NOT NULL CHECK (quantity > 0),
    unit_price        DECIMAL(10,2)   NOT NULL CHECK (unit_price >= 0),
    product_snapshot  JSONB           -- snapshot of product at time of order
);

CREATE INDEX idx_order_items_order   ON order_items(order_id);
CREATE INDEX idx_order_items_product ON order_items(product_id);
CREATE INDEX idx_order_items_seller  ON order_items(seller_id);

-- ============================================================
-- PAYMENTS
-- ============================================================
CREATE TYPE payment_tx_status AS ENUM ('pending','succeeded','failed','refunded');

CREATE TABLE IF NOT EXISTS payments (
    id                          SERIAL PRIMARY KEY,
    order_id                    INTEGER             NOT NULL UNIQUE REFERENCES orders(id),
    user_id                     INTEGER             NOT NULL REFERENCES users(id),
    amount                      DECIMAL(10,2)       NOT NULL,
    currency                    CHAR(3)             NOT NULL DEFAULT 'USD',
    status                      payment_tx_status   NOT NULL DEFAULT 'pending',
    stripe_payment_intent_id    VARCHAR(255),
    stripe_client_secret        VARCHAR(500),
    failure_reason              TEXT,
    created_at                  TIMESTAMPTZ         NOT NULL DEFAULT NOW(),
    updated_at                  TIMESTAMPTZ         NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_payments_order  ON payments(order_id);
CREATE INDEX idx_payments_user   ON payments(user_id);
CREATE INDEX idx_payments_status ON payments(status);

-- ============================================================
-- SELLER PROFILES (extended seller info)
-- ============================================================
CREATE TABLE IF NOT EXISTS seller_profiles (
    id              SERIAL PRIMARY KEY,
    user_id         INTEGER      NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    store_name      VARCHAR(255) NOT NULL,
    store_slug      VARCHAR(255) NOT NULL UNIQUE,
    description     TEXT,
    logo_url        TEXT,
    is_verified     BOOLEAN      NOT NULL DEFAULT FALSE,
    rating_avg      DECIMAL(3,2) NOT NULL DEFAULT 0,
    total_sales     INTEGER      NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ============================================================
-- WISHLIST
-- ============================================================
CREATE TABLE IF NOT EXISTS wishlist (
    id          SERIAL PRIMARY KEY,
    user_id     INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    product_id  INTEGER     NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, product_id)
);

-- ============================================================
-- COUPONS / DISCOUNTS
-- ============================================================
CREATE TYPE coupon_type AS ENUM ('percentage', 'fixed');

CREATE TABLE IF NOT EXISTS coupons (
    id              SERIAL PRIMARY KEY,
    code            VARCHAR(50)     NOT NULL UNIQUE,
    type            coupon_type     NOT NULL,
    value           DECIMAL(10,2)   NOT NULL,
    min_order_amount DECIMAL(10,2)  DEFAULT 0,
    max_uses        INTEGER,
    used_count      INTEGER         NOT NULL DEFAULT 0,
    expires_at      TIMESTAMPTZ,
    is_active       BOOLEAN         NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

-- ============================================================
-- SEED ADMIN USER (password: Admin@123456)
-- ============================================================
INSERT INTO users (name, email, password_hash, role, is_active, email_verified)
VALUES ('Admin', 'admin@ecommerce.com', '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewFX5mJbNGpMmhQq', 'admin', TRUE, TRUE)
ON CONFLICT (email) DO NOTHING;
