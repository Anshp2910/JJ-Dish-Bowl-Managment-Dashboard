import type { VercelRequest, VercelResponse } from '@vercel/node';
import { Pool } from 'pg';

let pool: Pool | null = null;

export function getPool(): Pool {
  if (!pool) {
    const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.PRISMA_DATABASE_URL;
    if (!connectionString) {
      throw new Error('No database connection string found. Make sure Prisma Postgres is connected.');
    }
    pool = new Pool({
      connectionString,
      ssl: { rejectUnauthorized: false },
      max: 1,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
    });
  }
  return pool;
}

export async function query<T>(text: string, params?: unknown[]): Promise<T[]> {
  const pool = getPool();
  const res = await pool.query(text, params);
  return res.rows as T[];
}

/**
 * Shared DB helper, not a route. Vercel maps every TypeScript file under api/
 * to a URL, so answer politely instead of crashing if it is requested directly.
 */
export default function handler(_req: VercelRequest, res: VercelResponse) {
  res.status(404).json({ error: 'Not found' });
}
