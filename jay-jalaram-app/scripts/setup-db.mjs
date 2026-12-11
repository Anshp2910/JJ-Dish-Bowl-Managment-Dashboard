// ===========================
// Setup database tables
// ===========================

import { Pool } from 'pg';

const DATABASE_URL = process.env.DATABASE_URL || 
  'postgresql://neondb_owner:npg_nGQYzkqj74WZ@ep-red-sound-bevwgqvb-pooler.c-9.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require';

const pool = new Pool({
  connectionString: DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  max: 1,
});

console.log('Setting up database tables...');

try {
  // Create tables if they don't exist
  await pool.query(`
    CREATE TABLE IF NOT EXISTS public.inventory (
      id TEXT PRIMARY KEY,
      code TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      total_qty INTEGER NOT NULL DEFAULT 0,
      available_qty INTEGER NOT NULL DEFAULT 0,
      rented_price INTEGER NOT NULL DEFAULT 0,
      missing_charge INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS public.customers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      phone TEXT,
      address TEXT,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS public.orders (
      id TEXT PRIMARY KEY,
      order_no TEXT UNIQUE NOT NULL,
      customer_id TEXT REFERENCES public.customers(id),
      status TEXT NOT NULL DEFAULT 'BOOKED',
      grand_total INTEGER NOT NULL DEFAULT 0,
      balance_due INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS public.order_items (
      order_id TEXT REFERENCES public.orders(id),
      inventory_id TEXT REFERENCES public.inventory(id),
      inventory_code TEXT,
      inventory_name TEXT,
      rented_qty INTEGER NOT NULL DEFAULT 0,
      returned_good_qty INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (order_id, inventory_id)
    );

    CREATE TABLE IF NOT EXISTS public.loss_log (
      id TEXT PRIMARY KEY,
      order_item_id TEXT,
      inventory_id TEXT,
      loss_type TEXT NOT NULL,
      value INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );
  `);

  console.log('✓ Tables created/verified');
  console.log('Database is ready for use at:', DATABASE_URL.substring(0, 80) + '...');
} catch (error) {
  console.error('Error setting up database:', error.message);
  process.exit(1);
} finally {
  await pool.end();
}