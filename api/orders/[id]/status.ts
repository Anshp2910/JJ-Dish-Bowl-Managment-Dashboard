import type { VercelRequest, VercelResponse } from '@vercel/node';
import { Pool } from 'pg';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

const transitions: Record<string, string> = {
  BOOKED: 'OUT_FOR_DELIVERY',
  OUT_FOR_DELIVERY: 'RETURN_INSPECTION',
  OVERDUE: 'RETURN_INSPECTION',
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const { id } = req.query;
  const { status } = req.body ?? {};

  try {
    const row = await pool.query('SELECT * FROM public.orders WHERE id = $1', [id]);
    if (row.rowCount === 0) return res.status(404).json({ error: 'Not found' });
    const order = row.rows[0];

    const target = transitions[order.status];
    if (!target || status !== target) {
      return res.status(409).json({
        error: target
          ? `This order can only move to ${target} next`
          : 'This order cannot move forward from its current status',
      });
    }
    const stamp = new Date().toISOString();
    await pool.query('UPDATE public.orders SET status = $1, updated_at = $2 WHERE id = $3', [target, stamp, id]);
    res.json({ id, status: target, updatedAt: stamp });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Internal server error' });
  }
}