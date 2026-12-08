import type { VercelRequest, VercelResponse } from '@vercel/node';
import { Pool } from 'pg';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const { id } = req.query;
  const { method } = req;

  try {
    if (method === 'PATCH') {
      const { name, phone, address } = req.body ?? {};
      const sets: string[] = [];
      const params: unknown[] = [];
      const push = (column: string, value: unknown) => {
        sets.push(`${column} = $${params.length + 1}`);
        params.push(value);
      };
      if (name !== undefined) {
        if (!name.trim()) return res.status(400).json({ error: 'Name cannot be empty' });
        push('name', name.trim());
      }
      if (phone !== undefined) {
        if (!/^[6-9]\d{9}$/.test(String(phone))) return res.status(400).json({ error: 'Enter a valid 10-digit mobile number' });
        const clash = await pool.query('SELECT 1 FROM public.customers WHERE phone = $1 AND id <> $2 LIMIT 1', [phone, id]);
        if (clash.rowCount > 0) return res.status(409).json({ error: 'Another customer already uses this mobile number' });
        push('phone', phone);
      }
      if (address !== undefined) push('address', address);
      if (sets.length === 0) return res.status(400).json({ error: 'No fields to update' });
      push('updated_at', new Date().toISOString());
      params.push(id);
      await pool.query(`UPDATE public.customers SET ${sets.join(', ')} WHERE id = $${params.length}`, params);
      const row = await pool.query('SELECT * FROM public.customers WHERE id = $1', [id]);
      if (row.rowCount === 0) return res.status(404).json({ error: 'Not found' });
      res.json(mapCustomer(row.rows[0]));
    } else if (method === 'DELETE') {
      const active = await pool.query('SELECT 1 FROM public.orders WHERE customer_id = $1 AND status <> $2 LIMIT 1', [id, 'SETTLED']);
      if (active.rowCount > 0) return res.status(409).json({ error: 'Customer has active orders' });
      await pool.query('DELETE FROM public.customers WHERE id = $1', [id]);
      res.json({ ok: true });
    } else {
      res.setHeader('Allow', ['PATCH', 'DELETE']);
      res.status(405).end(`Method ${req.method} Not Allowed`);
    }
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Internal server error' });
  }
}

function mapCustomer(r: any) {
  return { id: r.id, name: r.name, phone: r.phone, address: r.address, createdAt: r.created_at, updatedAt: r.updated_at };
}