import type { VercelRequest, VercelResponse } from '@vercel/node';
import { query } from '../db.js';
import { withAuth } from '../_lib/auth.js';

function rupeesToPaise(rupees: number): number {
  return Math.round(rupees * 100);
}

async function handlePatch(req: VercelRequest, res: VercelResponse) {
  const id = String(req.query.id);
  const { code, name, totalQty, rentedPrice, missingCharge } = req.body ?? {};
  const current = await query<any>('SELECT * FROM public.inventory WHERE id = $1', [id]);
  if (current.length === 0) return res.status(404).json({ error: 'Not found' });
  const currentRow = current[0];

  if (code !== undefined) {
    const clash = await query('SELECT 1 FROM public.inventory WHERE UPPER(code) = UPPER($1) AND id <> $2 LIMIT 1', [code, id]);
    if (clash.length > 0) return res.status(409).json({ error: `Item code ${code} already exists` });
  }
  if (totalQty !== undefined) {
    const outOnRent = Number(currentRow.total_qty) - Number(currentRow.available_qty);
    if (totalQty < outOnRent) {
      return res.status(409).json({ error: `Cannot reduce total below ${outOnRent} pcs out on rent` });
    }
  }

  const sets: string[] = [];
  const params: unknown[] = [];
  const push = (column: string, value: unknown) => {
    sets.push(`${column} = $${params.length + 1}`);
    params.push(value);
  };
  if (code !== undefined) push('code', code);
  if (name !== undefined) push('name', name);
  if (rentedPrice !== undefined) push('rented_price', rupeesToPaise(rentedPrice));
  if (missingCharge !== undefined) push('missing_charge', rupeesToPaise(missingCharge));
  if (totalQty !== undefined) {
    push('total_qty', totalQty);
    const outOnRent = Number(currentRow.total_qty) - Number(currentRow.available_qty);
    push('available_qty', totalQty - outOnRent);
  }
  if (sets.length === 0) return res.status(400).json({ error: 'No fields to update' });
  push('updated_at', new Date().toISOString());
  params.push(id);
  await query(`UPDATE public.inventory SET ${sets.join(', ')} WHERE id = $${params.length}`, params);
  const row = await query<any>('SELECT * FROM public.inventory WHERE id = $1', [id]);
  res.json(mapInventory(row[0]));
}

async function handleDelete(req: VercelRequest, res: VercelResponse) {
  const id = String(req.query.id);
  const inUse = await query(
    `SELECT 1 FROM public.orders WHERE status = ANY($1) AND id IN (
       SELECT order_id FROM public.order_items WHERE inventory_id = $2
     ) LIMIT 1`,
    [['BOOKED', 'OUT_FOR_DELIVERY', 'RETURN_INSPECTION', 'OVERDUE', 'DISPATCHED'], id],
  );
  if (inUse.length > 0) return res.status(409).json({ error: 'Item is out on an active order' });
  const history = await query('SELECT 1 FROM public.order_items WHERE inventory_id = $1 LIMIT 1', [id]);
  if (history.length > 0) return res.status(409).json({ error: 'Item appears in past orders and cannot be deleted' });
  await query('DELETE FROM public.inventory WHERE id = $1', [id]);
  res.json({ ok: true });
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const { method } = req;
  try {
    if (method === 'PATCH') {
      await withAuth(handlePatch)(req, res);
    } else if (method === 'DELETE') {
      await withAuth(handleDelete)(req, res);
    } else {
      res.setHeader('Allow', ['PATCH', 'DELETE']);
      res.status(405).end(`Method ${req.method} Not Allowed`);
    }
  } catch (e: any) {
    if (e?.code === '23503') {
      return res.status(409).json({ error: 'Item is referenced by existing orders and cannot be deleted' });
    }
    console.error(e);
    res.status(500).json({ error: 'Internal server error' });
  }
}

function mapInventory(r: any) {
  return {
    id: r.id, code: r.code, name: r.name,
    totalQty: Number(r.total_qty), availableQty: Number(r.available_qty),
    rentedPrice: Number(r.rented_price), missingCharge: Number(r.missing_charge),
    createdAt: r.created_at, updatedAt: r.updated_at,
  };
}