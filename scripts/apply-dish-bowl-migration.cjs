/**
 * Applies the dish & bowl migration to the live database and reconciles the
 * Prisma migration ledger so `prisma migrate status` stays clean.
 *
 * Usage: node --env-file=.env.migrate scripts/apply-dish-bowl-migration.cjs
 */
const { Client } = require('pg');
const { createHash, randomUUID } = require('crypto');
const { readFileSync } = require('fs');
const { join } = require('path');

const MIGRATION = '20261212000001_dish_bowl_migration';
const FILE = join(
  process.cwd(),
  'prisma',
  'migrations',
  MIGRATION,
  'migration.sql',
);

(async () => {
  const sql = readFileSync(FILE, 'utf8');
  const checksum = createHash('sha256').update(sql).digest('hex');
  const c = new Client({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
  });
  await c.connect();
  try {
    console.log('Applying', MIGRATION, '...');
    await c.query(sql);
    console.log('Migration SQL applied.');

    const existing = await c.query(
      'SELECT id FROM public._prisma_migrations WHERE migration_name = $1',
      [MIGRATION],
    );
    if (existing.rows.length > 0) {
      await c.query(
        `UPDATE public._prisma_migrations
            SET checksum = $2,
                finished_at = NOW(),
                rolled_back_at = NULL,
                logs = NULL,
                applied_steps_count = 1
          WHERE migration_name = $1`,
        [MIGRATION, checksum],
      );
    } else {
      await c.query(
        `INSERT INTO public._prisma_migrations
           (id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count)
         VALUES ($1, $2, NOW(), $3, NULL, NULL, NOW(), 1)`,
        [randomUUID(), checksum, MIGRATION],
      );
    }
    console.log('Prisma ledger updated.');

    for (const table of ['inventory', 'order_items', 'loss_log']) {
      const cols = await c.query(
        `SELECT column_name FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = $1
          ORDER BY ordinal_position`,
        [table],
      );
      console.log(`${table}: ${cols.rows.map((r) => r.column_name).join(', ')}`);
    }
  } finally {
    await c.end();
  }
})().catch((e) => {
  console.error('FATAL:', e.message);
  process.exit(1);
});
