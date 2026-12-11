import type { VercelRequest, VercelResponse } from '@vercel/node';
import { query } from './db.js';
import { withAuth } from './_lib/auth.js';

function rupeesToPaise(rupees: number): number {
  return Math.round(rupees * 100);
}

async function handleGet(_req: VercelRequest, res: VercelResponse) {
  const result = await query<any>('SELECT * FROM public.inventory ORDER BY code');
  res.json(result.map(mapInventory));
}

async function handlePost(req: VercelRequest, res: VercelResponse) {
  const { code, name, totalQty, rentedPrice, missingCharge } = req.body;
  if (!code || !name || !Number.isInteger(totalQty) || totalQty < 1) {
    return res.status(400).json({ error: 'Item code, name and a valid total quantity are required' });
  }
  const clash = await query('SELECT 1 FROM public.inventory WHERE UPPER(code) = UPPER($1) LIMIT 1', [code]);
  if (clash.length > 0) return res.status(409).json({ error: `Item code ${code} already exists` });
  const id = `inv-${Date.now()}`;
  const stamp = new Date().toISOString();
  const rentedPricePaise = rupeesToPaise(rentedPrice ?? 0);
  const missingChargePaise = rupeesToPaise(missingCharge ?? 0);
  await query(
    `INSERT INTO public.inventory (id, code, name, total_qty, available_qty, rented_price, missing_charge, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $4, $5, $6, $7, $7)`,
    [id, code, name, totalQty, rentedPricePaise, missingChargePaise, stamp],
  );
  res.json({ id, code, name, totalQty, availableQty: totalQty, rentedPrice: rentedPricePaise, missingCharge: missingChargePaise, createdAt: stamp, updatedAt: stamp });
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const { method } = req;
  try {
    if (method === 'GET') {
      await handleGet(req, res);
    } else if (method === 'POST') {
      await withAuth(handlePost)(req, res);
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