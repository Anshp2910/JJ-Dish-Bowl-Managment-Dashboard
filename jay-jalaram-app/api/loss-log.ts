import type { VercelRequest, VercelResponse } from '@vercel/node';
import { query } from './db.js';

export default async function handler(_req: VercelRequest, res: VercelResponse) {
  try {
    const rows = await query<{
      id: string; order_id: string; order_no: string; customer_id: string; customer_name: string;
      item_code: string; item_name: string; missing_qty: number; missing_charge_rate: number;
      total_loss_amount: number; recorded_at: string;
    }>('SELECT * FROM loss_log ORDER BY recorded_at DESC');
    res.json(
      rows.map((r) => ({
        id: r.id,
        orderId: r.order_id,
        orderNo: r.order_no,
        customerId: r.customer_id,
        customerName: r.customer_name,
        itemCode: r.item_code,
        itemName: r.item_name,
        missingQty: Number(r.missing_qty),
        missingChargeRate: Number(r.missing_charge_rate),
        totalLossAmount: Number(r.total_loss_amount),
        recordedAt: r.recorded_at,
      })),
    );
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Internal server error' });
  }
}