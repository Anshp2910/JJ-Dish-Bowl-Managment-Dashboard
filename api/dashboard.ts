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
    const orders = await query<{ status: string; balance_due: number; grand_total: number }>(
      'SELECT status, balance_due, grand_total FROM public.orders',
    );
    const inv = await query<{ total_qty: number; available_qty: number }>(
      'SELECT total_qty, available_qty FROM public.inventory',
    );
    let itemsOut = 0;
    let itemsAvailable = 0;
    let lowStockCount = 0;
    for (const i of inv) {
      itemsOut += Number(i.total_qty) - Number(i.available_qty);
      itemsAvailable += Number(i.available_qty);
      if (Number(i.available_qty) < Math.max(20, Number(i.total_qty) * 0.2)) lowStockCount += 1;
    }
    res.json({
      totalRevenue: orders.reduce((s, o) => s + Number(o.grand_total), 0),
      activeOrdersOut: orders.filter((o) =>
        ['BOOKED', 'OUT_FOR_DELIVERY', 'DISPATCHED'].includes(o.status)
      ).length,
      pendingBalanceDues: orders
        .filter((o) => o.status !== 'SETTLED')
        .reduce((s, o) => s + Number(o.balance_due), 0),
      itemsOut,
      itemsAvailable,
      lowStockCount,
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Internal server error' });
  }
}