import type { VercelRequest, VercelResponse } from '@vercel/node';
import { Pool } from 'pg';

let pool: Pool | null = null;

function getPool(): Pool {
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

async function query<T>(text: string, params?: unknown[]): Promise<T[]> {
  const pool = getPool();
  const res = await pool.query(text, params);
  return res.rows as T[];
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const rows = await query<{ code: string; name: string; qty: number }>(
      `SELECT i.code, i.name, SUM(oi.rented_qty) AS qty
         FROM public.order_items oi JOIN public.inventory i ON i.id = oi.inventory_id
        GROUP BY i.code, i.name ORDER BY qty DESC LIMIT 6`,
    );
    const maxCount = Math.max(...rows.map((r) => Number(r.qty)), 1);
    res.json(
      rows.map((r) => ({
        code: r.code,
        name: r.name,
        timesRented: Number(r.qty),
        percentage: (Number(r.qty) / maxCount) * 100,
      })),
    );
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Internal server error' });
  }
}