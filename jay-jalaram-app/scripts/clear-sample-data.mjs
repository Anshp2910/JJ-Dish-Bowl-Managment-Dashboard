// ===========================
// Clear sample data from production database
// ===========================

import { Pool } from 'pg';

const DATABASE_URL = process.env.DATABASE_URL || 
  'postgresql://neondb_owner:npg_nGQYzkqj74WZ@ep-red-sound-bevwgqvb-pooler.c-9.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require';

const pool = new Pool({
  connectionString: DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  max: 1,
});

console.log('Clearing all data from production database...');

const before = await pool.query(`
  SELECT 'inventory' AS t, count(*)::int AS n FROM public.inventory
  UNION ALL SELECT 'customers', count(*)::int FROM public.customers
  UNION ALL SELECT 'orders', count(*)::int FROM public.orders
  UNION ALL SELECT 'order_items', count(*)::int FROM public.order_items
  UNION ALL SELECT 'loss_log', count(*)::int FROM public.loss_log
`);
console.log('Before truncate:', JSON.stringify(before.rows, null, 2));

await pool.query('TRUNCATE public.order_items, public.loss_log, public.orders, public.inventory, public.customers RESTART IDENTITY CASCADE');

const after = await pool.query(`
  SELECT 'inventory' AS t, count(*)::int AS n FROM public.inventory
  UNION ALL SELECT 'customers', count(*)::int FROM public.customers
  UNION ALL SELECT 'orders', count(*)::int FROM public.orders
  UNION ALL SELECT 'order_items', count(*)::int FROM public.order_items
  UNION ALL SELECT 'loss_log', count(*)::int FROM public.loss_log
`);
console.log('After truncate:', JSON.stringify(after.rows, null, 2));

const total = after.rows.reduce((sum, r) => sum + r.n, 0);
console.log(total === 0 ? '✓ Database cleared successfully' : `✗ Still ${total} rows remaining`);

await pool.end();
process.exit(total === 0 ? 0 : 1);