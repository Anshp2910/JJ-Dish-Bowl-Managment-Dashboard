import type { VercelRequest, VercelResponse } from '@vercel/node';
import { query } from '../../db.js';
import { withAuth } from '../../_lib/auth.js';

async function loadOrderItems(orderId: string) {
  const rows = await query<any>(
    `SELECT oi.order_id, oi.inventory_id, oi.inventory_code, oi.inventory_name, oi.rented_qty,
            oi.returned_good_qty, oi.missing_qty, oi.missing_charge_rate, oi.added_missing_charge,
            oi.rented_price
       FROM public.order_items oi WHERE oi.order_id = $1`,
    [orderId],
  );
  return rows.map(mapOrderItem);
}

function mapOrderItem(r: any) {
  return {
    inventoryId: r.inventory_id, inventoryCode: r.inventory_code, inventoryName: r.inventory_name,
    rentedPrice: Number(r.rented_price), rentedQty: Number(r.rented_qty),
    returnedGoodQty: Number(r.returned_good_qty), missingQty: Number(r.missing_qty),
    missingChargeRate: Number(r.missing_charge_rate), addedMissingCharge: Number(r.added_missing_charge),
  };
}

async function handlePost(req: VercelRequest, res: VercelResponse) {
  const id = String(req.query.id);

  try {
    const order = await query<any>('SELECT * FROM public.orders WHERE id = $1', [id]);
    if (order.length === 0) return res.status(404).json({ error: 'Not found' });
    const orderRow = order[0];

    if (orderRow.status !== 'RETURNED_UNPAID') {
      return res.status(409).json({ error: 'Only returned (unpaid) orders can be settled' });
    }

    const stamp = new Date().toISOString();
    await query(
      'UPDATE public.orders SET balance_due = 0, status = $1, settled_at = $2, updated_at = $2 WHERE id = $3',
      ['SETTLED', stamp, id],
    );

    const updated = await query<any>('SELECT * FROM public.orders WHERE id = $1', [id]);
    const items = await loadOrderItems(id);
    const u = updated[0];
    res.json({
      id: u.id, orderNo: u.order_no, customerId: u.customer_id,
      customerName: u.customer_name, customerPhone: u.customer_phone,
      customerAddress: u.customer_address, orderDate: u.order_date,
      returnDate: u.return_date, durationDays: Number(u.duration_days),
      status: u.status, items,
      baseRentalTotal: Number(u.base_rental_total), missingDamageTotal: Number(u.missing_damage_total),
      grandTotal: Number(u.grand_total), advancePaid: Number(u.advance_paid), balanceDue: Number(u.balance_due),
      settledAt: u.settled_at ?? undefined, createdAt: u.created_at, updatedAt: u.updated_at,
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'POST') {
    await withAuth(handlePost)(req, res);
  } else {
    res.setHeader('Allow', ['POST']);
    res.status(405).end(`Method ${req.method} Not Allowed`);
  }
}