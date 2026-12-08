import { Pool } from 'pg';
import fs from 'fs';
import 'dotenv/config';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.PRISMA_DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

console.log('DATABASE_URL:', (process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.PRISMA_DATABASE_URL)?.substring(0, 50) + '...');

async function runMigration() {
  console.log('Running migration...');
  try {
    // Create public schema if it doesn't exist
    await pool.query('CREATE SCHEMA IF NOT EXISTS public');
    
    // Create tables directly
    await pool.query(`
      CREATE TABLE IF NOT EXISTS public.inventory (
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
    `);
    
    await pool.query(`
      CREATE TABLE IF NOT EXISTS public.customers (
        id         TEXT PRIMARY KEY,
        name       TEXT NOT NULL,
        phone      TEXT NOT NULL,
        address    TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
    `);
    
    await pool.query(`
      CREATE TABLE IF NOT EXISTS public.orders (
        id                  TEXT PRIMARY KEY,
        order_no            TEXT NOT NULL,
        customer_id         TEXT NOT NULL REFERENCES public.customers(id),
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
    `);
    
    await pool.query(`
      CREATE TABLE IF NOT EXISTS public.order_items (
        order_id            TEXT NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
        inventory_id        TEXT NOT NULL REFERENCES public.inventory(id),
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
    `);
    
    await pool.query(`
      CREATE TABLE IF NOT EXISTS public.loss_log (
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
    `);
    
    await pool.query(`ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS settled_at TEXT;`);
    
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_order_items_order ON public.order_items(order_id);`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_order_items_inventory ON public.order_items(inventory_id);`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_orders_customer ON public.orders(customer_id);`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);`);
    await pool.query(`CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_order_no ON public.orders(order_no);`);
    
    console.log('Migration completed successfully!');
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

runMigration();