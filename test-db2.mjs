import { Pool } from 'pg';

const pool = new Pool({
  connectionString: 'postgresql://neondb_owner:npg_dYWTpBItZ3H0@ep-late-band-bdxi9g8y-pooler.c-8.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require',
  max: 1,
});

pool.query("SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename", (err, res) => {
  console.log('Tables:', err ? err.message : res.rows.map(r => r.tablename));
  pool.end();
});