import type { VercelRequest, VercelResponse } from '@vercel/node';
import { Pool } from 'pg';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const { method } = req;

  try {
    if (method === 'GET') {
      const result = await pool.query('SELECT * FROM public.customers ORDER BY name');
      res.json(result.rows.map(mapCustomer));
    } else if (method === 'POST') {
      const { name, phone, address } = req.body;
      if (!name?.trim() || !/^[6-9]\d{9}$/.test(String(phone ?? ''))) {
        return res.status(400).json({ error: 'Valid customer name and 10-digit mobile number are required' });
      }
      const existing = await pool.query('SELECT * FROM public.customers WHERE phone = $1', [phone]);
      if (existing.rowCount > 0) return res.json(mapCustomer(existing.rows[0]));
      const id = `cust-${Date.now()}`;
      const stamp = new Date().toISOString();
      await pool.query(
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