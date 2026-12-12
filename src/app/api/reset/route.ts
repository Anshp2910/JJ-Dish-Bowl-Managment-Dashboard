import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getAuthFromRequest, createUnauthorizedResponse } from '@/lib/auth-verify';

const dropSchema = `
DROP TABLE IF EXISTS loss_log CASCADE;
DROP TABLE IF EXISTS order_items CASCADE;
DROP TABLE IF EXISTS orders CASCADE;
DROP TABLE IF EXISTS inventory CASCADE;
DROP TABLE IF EXISTS customers CASCADE;
`;

const schema = `
SET search_path = public;

CREATE TABLE IF NOT EXISTS inventory (
  id                   TEXT PRIMARY KEY,
  code                 TEXT NOT NULL,
  name                 TEXT NOT NULL,
  dish_qty             INTEGER NOT NULL DEFAULT 0,
  bowl_qty             INTEGER NOT NULL DEFAULT 0,
  combined_rate_per_pc NUMERIC NOT NULL DEFAULT 0,
  dish_missing_rate    NUMERIC NOT NULL DEFAULT 0,
  bowl_missing_rate    NUMERIC NOT NULL DEFAULT 0,
  created_at           TEXT NOT NULL,
  updated_at           TEXT NOT NULL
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
  order_id              TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  inventory_id          TEXT NOT NULL REFERENCES inventory(id),
  inventory_code        TEXT NOT NULL,
  inventory_name        TEXT NOT NULL,
  rented_dish_qty       INTEGER NOT NULL DEFAULT 0,
  rented_bowl_qty       INTEGER NOT NULL DEFAULT 0,
  returned_good_dish_qty INTEGER NOT NULL DEFAULT 0,
  returned_good_bowl_qty INTEGER NOT NULL DEFAULT 0,
  missing_dish_qty      INTEGER NOT NULL DEFAULT 0,
  missing_bowl_qty      INTEGER NOT NULL DEFAULT 0,
  dish_missing_rate     NUMERIC NOT NULL DEFAULT 0,
  bowl_missing_rate     NUMERIC NOT NULL DEFAULT 0,
  added_missing_charge  NUMERIC NOT NULL DEFAULT 0,
  combined_rate_per_pc  NUMERIC NOT NULL DEFAULT 0,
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
  missing_dish_qty    INTEGER NOT NULL DEFAULT 0,
  missing_bowl_qty    INTEGER NOT NULL DEFAULT 0,
  dish_missing_rate   NUMERIC NOT NULL DEFAULT 0,
  bowl_missing_rate   NUMERIC NOT NULL DEFAULT 0,
  total_loss_amount   NUMERIC NOT NULL,
  recorded_at         TEXT NOT NULL
);

ALTER TABLE orders ADD COLUMN IF NOT EXISTS settled_at TEXT;

CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_inventory ON order_items(inventory_id);
CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_order_no ON orders(order_no);
`;

export async function POST(request: NextRequest) {
  const auth = await getAuthFromRequest(request);
  if (!auth) {
    return createUnauthorizedResponse();
  }

  try {
    // Drop all tables
    const dropStatements = dropSchema.split(';').filter(s => s.trim());
    for (const stmt of dropStatements) {
      if (stmt.trim()) {
        await query(stmt.trim());
      }
    }
    
    // Create tables
    const statements = schema.split(';').filter(s => s.trim());
    for (const stmt of statements) {
      if (stmt.trim()) {
        await query(stmt.trim());
      }
    }
    return NextResponse.json({ success: true, message: 'Database reset and schema initialized' });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'Failed to reset database', details: String(e) }, { status: 500 });
  }
}