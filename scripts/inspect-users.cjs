const { Client } = require('pg');
(async () => {
  const c = new Client({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
  await c.connect();
  const r = await c.query('SELECT id, email, name, "password" IS NOT NULL AS has_password FROM public."User"');
  console.log('USERS:', JSON.stringify(r.rows, null, 2));
  const t = await c.query(`SELECT column_name, data_type FROM information_schema.columns WHERE table_schema='public' AND table_name='User' ORDER BY ordinal_position`);
  console.log('USER COLS:', t.rows.map((x) => `${x.column_name}:${x.data_type}`).join(', '));
  await c.end();
})().catch((e) => { console.error('FATAL:', e.message); process.exit(1); });
