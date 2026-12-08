-- ===========================
-- Jay Jalaram Rentals — Postgres schema
--
-- Apply with:
--   psql "$DATABASE_URL" -f schema.sql
--
-- Never commit credentials — point DATABASE_URL at your database
-- (local Postgres, or a hosted provider) instead.
-- ===========================

SET search_path = public;

CREATE TABLE IF NOT EXISTS inventory (
  id             TEXT PRIMARY KEY,
  code           TEXT NOT NULL,
  name           TEXT NOT NULL,
  total_qty      INTEGER NOT NULL,
  available_qty  INTEGER NOT NULL,
  rented_price   NUMERIC NOT NULL DEFAULT 0,
  missing_charge NUMERIC NOT NULL DEFAULT 0,
  created_at     TEXT NOT NULL,
  updated_at     TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS customers (
  id         TEXT PRIMARY KEY,
  name       TEXT NOT NULL,
  phone      TEXT NOT NULL,
  address    TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
  id                  TEXT PRIMARY KEY,
  order_no            TEXT NOT NULL,
  customer_id         TEXT NOT NULL REFERENCES customers(id),
  customer_name       TEXT NOT NULL,
  customer_phone      TEXT NOT NULL,
  customer_address    TEXT NOT NULL,
  order_date          TEXT NOT NULL,
  return_date         TEXT NOT NULL,
  duration_days       INTEGER NOT NULL,
  status              TEXT NOT NULL DEFAULT 'BOOKED',
  base_rental_total   NUMERIC NOT NULL DEFAULT 0,
  missing_damage_total NUMERIC NOT NULL DEFAULT 0,
  grand_total         NUMERIC NOT NULL DEFAULT 0,
  advance_paid        NUMERIC NOT NULL DEFAULT 0,
  balance_due         NUMERIC NOT NULL DEFAULT 0,
  settled_at          TEXT,
  created_at          TEXT NOT NULL,
  updated_at          TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS order_items (
  order_id            TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  inventory_id        TEXT NOT NULL REFERENCES inventory(id),
  inventory_code      TEXT NOT NULL,
  inventory_name      TEXT NOT NULL,
  rented_qty          INTEGER NOT NULL,
  returned_good_qty   INTEGER NOT NULL DEFAULT 0,
  missing_qty         INTEGER NOT NULL DEFAULT 0,
  missing_charge_rate NUMERIC NOT NULL DEFAULT 0,
  added_missing_charge NUMERIC NOT NULL DEFAULT 0,
  rented_price        NUMERIC NOT NULL DEFAULT 0,
  PRIMARY KEY (order_id, inventory_id)
);

CREATE TABLE IF NOT EXISTS loss_log (
  id                  TEXT PRIMARY KEY,
  order_id            TEXT NOT NULL,
  order_no            TEXT NOT NULL,
  customer_id         TEXT NOT NULL,
  customer_name       TEXT NOT NULL,
  item_code           TEXT NOT NULL,
  item_name           TEXT NOT NULL,
  missing_qty         INTEGER NOT NULL,
  missing_charge_rate NUMERIC NOT NULL,
  total_loss_amount   NUMERIC NOT NULL,
  recorded_at         TEXT NOT NULL
);

-- Idempotent upgrades for databases created before these columns existed
ALTER TABLE orders ADD COLUMN IF NOT EXISTS settled_at TEXT;

CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_inventory ON order_items(inventory_id);
CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_order_no ON orders(order_no);