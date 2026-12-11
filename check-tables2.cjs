const { Pool } = require('./node_modules/pg');
const pool = new Pool({
  connectionString: 'postgresql://neondb_owner:npg_dYWTpBItZ3H0@ep-late-band-bdxi9g8y-pooler.c-8.us-east-2.aws.neon.tech/neondb?channel_binding=require&sslmode=require',
  max: 1
});
// Check all tables in all schemas
pool.query("SELECT table_name, table_schema FROM information_schema.tables ORDER BY table_schema, table_name", (err, res) => {
  console.log('All tables:', res.rows);
  pool.end();
});