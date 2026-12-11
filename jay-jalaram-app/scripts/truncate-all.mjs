import { Pool } from 'pg';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.PRISMA_DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  max: 1,
});

const before = await pool.query(`
  SELECT 'inventory' AS t, count(*)::int AS n FROM public.inventory
  UNION ALL SELECT 'customers', count(*)::int FROM public.customers
  UNION ALL SELECT 'orders', count(*)::int FROM public.orders
  UNION ALL SELECT 'order_items', count(*)::int FROM public.order_items
  UNION ALL SELECT 'loss_log', count(*)::int FROM public.loss_log
`);
console.log('before:', JSON.stringify(before.rows));

await pool.query('TRUNCATE public.order_items, public.loss_log, public.orders, public.inventory, public.customers RESTART IDENTITY CASCADE');

const after = await pool.query(`
  SELECT 'inventory' AS t, count(*)::int AS n FROM public.inventory
  UNION ALL SELECT 'customers', count(*)::int FROM public.customers
  UNION ALL SELECT 'orders', count(*)::int FROM public.orders
  UNION ALL SELECT 'order_items', count(*)::int FROM public.order_items
  UNION ALL SELECT 'loss_log', count(*)::int FROM public.loss_log
`);
console.log('after:', JSON.stringify(after.rows));
const total = after.rows.reduce((sum, r) => sum + r.n, 0);
console.log(total === 0 ? 'EMPTY OK' : `STILL ${total} ROWS`);

await pool.end();
process.exit(total === 0 ? 0 : 1);
