import type { VercelRequest, VercelResponse } from '@vercel/node';
import { query } from '../../db.js';
import { withAuth } from '../../_lib/auth.js';

const LIVE_STATUSES = ['BOOKED', 'OUT_FOR_DELIVERY', 'RETURN_INSPECTION', 'OVERDUE', 'DISPATCHED'];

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
  const returnDetails: Array<{ inventoryId: string; returnedGoodQty: number }> =
    Array.isArray(req.body?.returnDetails) ? req.body.returnDetails : [];

  try {
    const order = await query<any>('SELECT * FROM public.orders WHERE id = $1', [id]);
    if (order.length === 0) return res.status(404).json({ error: 'Not found' });
    const orderRow = order[0];

    if (orderRow.status === 'SETTLED' || orderRow.status === 'RETURNED_UNPAID') {
      // idempotent - return current state
      const items = await loadOrderItems(id);
      res.json({
        id: orderRow.id, orderNo: orderRow.order_no, customerId: orderRow.customer_id,
        customerName: orderRow.customer_name, customerPhone: orderRow.customer_phone,
        customerAddress: orderRow.customer_address, orderDate: orderRow.order_date,
        returnDate: orderRow.return_date, durationDays: Number(orderRow.duration_days),
        status: orderRow.status, items,
        baseRentalTotal: Number(orderRow.base_rental_total), missingDamageTotal: Number(orderRow.missing_damage_total),
        grandTotal: Number(orderRow.grand_total), advancePaid: Number(orderRow.advance_paid), balanceDue: Number(orderRow.balance_due),
        settledAt: orderRow.settled_at ?? undefined, createdAt: orderRow.created_at, updatedAt: orderRow.updated_at,
      });
      return;
    }
    if (!LIVE_STATUSES.includes(orderRow.status)) {
      return res.status(409).json({ error: 'This order has already been inspected and confirmed' });
    }

    const items = await loadOrderItems(id);
    const stamp = new Date().toISOString();
    let missingDamageTotal = 0;

    for (const item of items) {
      const detail = returnDetails.find((r) => r.inventoryId === item.inventoryId);
      const returnedGood = Math.min(Math.max(detail?.returnedGoodQty ?? item.rentedQty, 0), item.rentedQty);
      const missingQty = item.rentedQty - returnedGood;
      const addedMissingCharge = missingQty * item.missingChargeRate;
      missingDamageTotal += addedMissingCharge;

      await query(
        `UPDATE public.order_items SET returned_good_qty = $1, missing_qty = $2, added_missing_charge = $3
         WHERE order_id = $4 AND inventory_id = $5`,
        [returnedGood, missingQty, addedMissingCharge, id, item.inventoryId],
      );
      await query(
        'UPDATE public.inventory SET available_qty = LEAST(total_qty, available_qty + $1), updated_at = $2 WHERE id = $3',
        [returnedGood, stamp, item.inventoryId],
      );
      if (missingQty > 0) {
        await query(
          `INSERT INTO public.loss_log (id, order_id, order_no, customer_id, customer_name,
             item_code, item_name, missing_qty, missing_charge_rate, total_loss_amount, recorded_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
          [`loss-${id}-${item.inventoryId}`, id, orderRow.order_no, orderRow.customer_id, orderRow.customer_name,
           item.inventoryCode, item.inventoryName, missingQty, item.missingChargeRate, addedMissingCharge, stamp],
        );
      }
    }

    const grandTotal = Number(orderRow.base_rental_total) + missingDamageTotal;
    const balanceDue = Math.max(0, grandTotal - Number(orderRow.advance_paid));
    await query(
      `UPDATE public.orders SET missing_damage_total = $1, grand_total = $2, balance_due = $3,
         status = 'RETURNED_UNPAID', updated_at = $4 WHERE id = $5`,
      [missingDamageTotal, grandTotal, balanceDue, stamp, id],
    );

    const updated = await query<any>('SELECT * FROM public.orders WHERE id = $1', [id]);
    const items2 = await loadOrderItems(id);
    const u = updated[0];
    res.json({
      id: u.id, orderNo: u.order_no, customerId: u.customer_id,
      customerName: u.customer_name, customerPhone: u.customer_phone,
      customerAddress: u.customer_address, orderDate: u.order_date,
      returnDate: u.return_date, durationDays: Number(u.duration_days),
      status: u.status, items: items2,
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