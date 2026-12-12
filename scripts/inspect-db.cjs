const { Client } = require('pg');

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL missing');
  process.exit(1);
}

(async () => {
  const client = new Client({ connectionString: url, ssl: { rejectUnauthorized: false } });
  await client.connect();

  const tables = await client.query(`
    SELECT table_schema, table_name
    FROM information_schema.tables
    WHERE table_schema IN ('public')
      AND table_type = 'BASE TABLE'
    ORDER BY table_name
  `);
  console.log('=== PUBLIC TABLES ===');
  for (const t of tables.rows) console.log(`- ${t.table_schema}.${t.table_name}`);

  const cols = await client.query(`
    SELECT table_name, column_name, data_type, is_nullable, column_default
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name IN ('inventory','order_items','orders','loss_log','customers','users')
    ORDER BY table_name, ordinal_position
  `);
  console.log('\n=== COLUMNS ===');
  let current = '';
  for (const c of cols.rows) {
    if (c.table_name !== current) {
      current = c.table_name;
      console.log(`\n[${c.table_name}]`);
    }
    console.log(`  ${c.column_name} :: ${c.data_type} ${c.is_nullable === 'NO' ? 'NOT NULL' : 'NULL'} ${c.column_default ? 'DEFAULT ' + c.column_default : ''}`);
  }

  console.log('\n=== ROW COUNTS ===');
  for (const name of ['inventory', 'orders', 'order_items', 'loss_log', 'customers', 'users']) {
    try {
      const r = await client.query(`SELECT COUNT(*)::int AS n FROM public."${name}"`);
      console.log(`  ${name}: ${r.rows[0].n}`);
    } catch (e) {
      console.log(`  ${name}: ERROR ${e.message}`);
    }
  }

  await client.end();
})().catch((e) => {
  console.error('FATAL:', e.message);
  process.exit(1);
});
