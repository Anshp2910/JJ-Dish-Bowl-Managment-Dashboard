import { Pool } from 'pg';

const pool = new Pool({
  connectionString: 'postgresql://neondb_owner:npg_dYWTpBItZ3H0@ep-late-band-bdxi9g8y-pooler.c-8.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require',
  max: 1,
});

pool.query('SELECT COUNT(*) as cnt FROM orders', (err, res) => {
  console.log('Error:', err ? err.message : 'none');
  console.log('Orders count:', res.rows[0].cnt);
  pool.query('SELECT COUNT(*) as cnt FROM customers', (err2, res2) => {
    console.log('Customers count:', res2.rows[0].cnt);
    pool.query('SELECT COUNT(*) as cnt FROM inventory', (err3, res3) => {
      console.log('Inventory count:', res3.rows[0].cnt);
      pool.end();
      console.log('Done');
    });
  });
});