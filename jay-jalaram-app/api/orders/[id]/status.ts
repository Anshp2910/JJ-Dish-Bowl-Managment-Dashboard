import type { VercelRequest, VercelResponse } from '@vercel/node';
import { query } from '../../db.js';
import { withAuth } from '../../_lib/auth.js';

const transitions: Record<string, string> = {
  BOOKED: 'OUT_FOR_DELIVERY',
  OUT_FOR_DELIVERY: 'RETURN_INSPECTION',
  OVERDUE: 'RETURN_INSPECTION',
};

async function handlePatch(req: VercelRequest, res: VercelResponse) {
  const { id } = req.query;
  const { status } = req.body ?? {};

  try {
    const row = await query<any>('SELECT * FROM public.orders WHERE id = $1', [id]);
    if (row.length === 0) return res.status(404).json({ error: 'Not found' });
    const order = row[0];

    const target = transitions[order.status];
    if (!target || status !== target) {
      return res.status(409).json({
        error: target
          ? `This order can only move to ${target} next`
          : 'This order cannot move forward from its current status',
      });
    }
    const stamp = new Date().toISOString();
    await query('UPDATE public.orders SET status = $1, updated_at = $2 WHERE id = $3', [target, stamp, id]);
    res.json({ id, status: target, updatedAt: stamp });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'PATCH') {
    await withAuth(handlePatch)(req, res);
  } else {
    res.setHeader('Allow', ['PATCH']);
    res.status(405).end(`Method ${req.method} Not Allowed`);
  }
}