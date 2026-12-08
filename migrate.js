import { Pool } from 'pg';
import fs from 'fs';
import 'dotenv/config';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

console.log('DATABASE_URL:', process.env.DATABASE_URL?.substring(0, 50) + '...');

async function runMigration() {
  const sql = fs.readFileSync('schema.sql', 'utf-8');
  console.log('Running migration...');
  try {
    await pool.query(sql);
    console.log('Migration completed successfully!');
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

runMigration();