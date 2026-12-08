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
      const result = await query<any>('SELECT * FROM public.customers ORDER BY name');
      res.json(result.map(mapCustomer));
    } else if (method === 'POST') {
      const { name, phone, address } = req.body;
      if (!name?.trim() || !/^[6-9]\d{9}$/.test(String(phone ?? ''))) {
        return res.status(400).json({ error: 'Valid customer name and 10-digit mobile number are required' });
      }
      const existing = await query<any>('SELECT * FROM public.customers WHERE phone = $1', [phone]);
      if (existing.length > 0) return res.json(mapCustomer(existing[0]));
      const id = `cust-${Date.now()}`;
      const stamp = new Date().toISOString();
      await query(
        'INSERT INTO public.customers (id, name, phone, address, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $5)',
        [id, name.trim(), phone, address ?? '', stamp],
      );
      res.json({ id, name: name.trim(), phone, address: address ?? '', createdAt: stamp, updatedAt: stamp });
    } else {
      res.setHeader('Allow', ['GET', 'POST']);
      res.status(405).end(`Method ${method} Not Allowed`);
    }
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Internal server error' });
  }
}

function mapCustomer(r: any) {
  return {
    id: r.id,
    name: r.name,
    phone: r.phone,
    address: r.address,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}