const { Client } = require('pg');
(async () => {
  const c = new Client({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
  await c.connect();
  try {
    const r = await c.query('SELECT migration_name, finished_at, rolled_back_at FROM public._prisma_migrations ORDER BY started_at');
    console.log('MIGRATIONS:', JSON.stringify(r.rows, null, 2));
  } catch (e) {
    console.log('MIGRATIONS ERROR:', e.message);
  }
  const fk = await c.query(`
    SELECT tc.table_name, tc.constraint_name, tc.constraint_type
    FROM information_schema.table_constraints tc
    WHERE tc.table_schema='public' AND tc.table_name IN ('inventory','order_items','orders','loss_log','customers')
    ORDER BY tc.table_name
  `);
  console.log('CONSTRAINTS:', JSON.stringify(fk.rows, null, 2));
  await c.end();
})().catch((e) => { console.error('FATAL:', e.message); process.exit(1); });
