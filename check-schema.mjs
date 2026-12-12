import { Pool } from 'pg';

const pool = new Pool({
  connectionString: 'postgresql://neondb_owner:npg_dYWTpBItZ3H0@ep-late-band-bdxi9g8y-pooler.c-8.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require',
  max: 1,
});

pool.query("(SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'customers' ORDER BY ordinal_position)", (err, res) => {
  console.log('Customers columns:', err ? err.message : res.rows.map(r => `${r.column_name} (${r.data_type})`));
  pool.query("(SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'inventory' ORDER BY ordinal_position)", (err2, res2) => {
    console.log('Inventory columns:', err2 ? err2.message : res2.rows.map(r => `${r.column_name} (${r.data_type})`));
    pool.query("(SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'orders' ORDER BY ordinal_position)", (err3, res3) => {
      console.log('Orders columns:', err3 ? err3.message : res3.rows.map(r => `${r.column_name} (${r.data_type})`));
      pool.query("(SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'loss_log' ORDER BY ordinal_position)", (err4, res4) => {
        console.log('Loss_log columns:', err4 ? err4.message : res4.rows.map(r => `${r.column_name} (${r.data_type})`));
        pool.end();
      });
    });
  });
});