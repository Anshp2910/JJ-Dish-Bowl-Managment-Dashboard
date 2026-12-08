import type { VercelRequest, VercelResponse } from '@vercel/node';
import { query } from '../../api-utils/db';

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