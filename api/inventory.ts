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
      const result = await pool.query('SELECT * FROM public.inventory ORDER BY code');
      res.json(result.rows.map(mapInventory));
    } else if (method === 'POST') {
      const { code, name, totalQty, rentedPrice, missingCharge } = req.body;
      if (!code || !name || !Number.isInteger(totalQty) || totalQty < 1) {
        return res.status(400).json({ error: 'Item code, name and a valid total quantity are required' });
      }
      const clash = await pool.query('SELECT 1 FROM public.inventory WHERE UPPER(code) = UPPER($1) LIMIT 1', [code]);
      if (clash.rowCount > 0) return res.status(409).json({ error: `Item code ${code} already exists` });
      const id = `inv-${Date.now()}`;
      const stamp = new Date().toISOString();
      await pool.query(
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