import { Pool } from 'pg';

const pool = new Pool({
  connectionString: 'postgresql://neondb_owner:npg_dYWTpBItZ3H0@ep-late-band-bdxi9g8y-pooler.c-8.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require',
  max: 1
});

pool.query("SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename", (err, res) => {
  console.log('Public tables:', res.rows.map(r => r.tablename));
  pool.query("SELECT COUNT(*) as cnt FROM inventory", (err2, res2) => {
    console.log('Inventory count:', res2.rows[0].cnt);
    pool.query("SELECT COUNT(*) as cnt FROM customers", (err3, res3) => {
      console.log('Customers count:', res3.rows[0].cnt);
      pool.query("SELECT COUNT(*) as cnt FROM orders", (err4, res4) => {
        console.log('Orders count:', res4.rows[0].cnt);
        pool.end();
        console.log('Database check complete');
        process.exit(0);
      });
    });
  });
});