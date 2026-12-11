const { Pool } = require('./node_modules/pg');
const pool = new Pool({
  connectionString: 'postgresql://neondb_owner:npg_dYWTpBItZ3H0@ep-late-band-bdxi9g8y-pooler.c-8.us-east-2.aws.neon.tech/neondb?channel_binding=require&sslmode=require',
  max: 1
});
pool.query("SELECT table_name FROM information_schema.tables WHERE table_schema='public'", (err, res) => {
  console.log('Tables:', res.rows);
  pool.end();
});