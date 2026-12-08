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
  const { method } = req;

  try {
    if (method === 'GET') {
      const result = await query<any>('SELECT * FROM public.inventory ORDER BY code');
      res.json(result.map(mapInventory));
    } else if (method === 'POST') {
      const { code, name, totalQty, rentedPrice, missingCharge } = req.body;
      if (!code || !name || !Number.isInteger(totalQty) || totalQty < 1) {
        return res.status(400).json({ error: 'Item code, name and a valid total quantity are required' });
      }
      const clash = await query('SELECT 1 FROM public.inventory WHERE UPPER(code) = UPPER($1) LIMIT 1', [code]);
      if (clash.length > 0) return res.status(409).json({ error: `Item code ${code} already exists` });
      const id = `inv-${Date.now()}`;
      const stamp = new Date().toISOString();
      await query(
        `INSERT INTO public.inventory (id, code, name, total_qty, available_qty, rented_price, missing_charge, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $4, $5, $6, $7, $7)`,
        [id, code, name, totalQty, rentedPrice ?? 0, missingCharge ?? 0, stamp],
      );
      res.json({ id, code, name, totalQty, availableQty: totalQty, rentedPrice: rentedPrice ?? 0, missingCharge: missingCharge ?? 0, createdAt: stamp, updatedAt: stamp });
    } else {
      res.setHeader('Allow', ['GET', 'POST']);
      res.status(405).end(`Method ${method} Not Allowed`);
    }
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Internal server error' });
  }
}

function mapInventory(r: any) {
  return {
    id: r.id,
    code: r.code,
    name: r.name,
    totalQty: Number(r.total_qty),
    availableQty: Number(r.available_qty),
    rentedPrice: Number(r.rented_price),
    missingCharge: Number(r.missing_charge),
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}