import { NextRequest } from 'next/server';
import { query } from '@/lib/db';
import { corsResponse } from '@/lib/cors';
import { getAuthFromRequest, createUnauthorizedResponse } from '@/lib/auth-verify';

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await getAuthFromRequest(request);
  if (!auth) {
    return createUnauthorizedResponse();
  }

  try {
    const { id } = await params;
    const body = await request.json();
    const returnDetails: Array<{ inventoryId: string; returnedGoodQty: number }> = body.returnDetails;

    const order = await query<any>('SELECT * FROM public.orders WHERE id = $1', [id]);
    if (order.length === 0) return corsResponse({ error: 'Order not found' }, { status: 404 });
    if (!['RETURN_INSPECTION', 'OVERDUE'].includes(order[0].status)) {
      return corsResponse({ error: 'Order is not in return inspection state' }, { status: 400 });
    }

    let missingDamageTotal = 0;

    for (const detail of returnDetails) {
      const item = await query<any>(
        'SELECT * FROM public.order_items WHERE order_id = $1 AND inventory_id = $2',
        [id, detail.inventoryId],
      );
      if (item.length === 0) continue;
      const invItem = item[0];
      const returnedGood = Math.min(detail.returnedGoodQty, Number(invItem.rented_qty));
      const missingQty = Number(invItem.rented_qty) - returnedGood;
      const addedMissingCharge = missingQty * Number(invItem.missing_charge_rate);
      missingDamageTotal += addedMissingCharge;

      await query(
        `UPDATE public.order_items SET returned_good_qty = $1, missing_qty = $2, added_missing_charge = $3 WHERE order_id = $4 AND inventory_id = $5`,
        [returnedGood, missingQty, addedMissingCharge, id, detail.inventoryId],
      );
      if (returnedGood > 0) {
        await query(
          'UPDATE public.inventory SET available_qty = available_qty + $1, updated_at = $2 WHERE id = $3',
          [returnedGood, new Date().toISOString(), detail.inventoryId],
        );
      }
    }

    const baseRental = Number(order[0].base_rental_total);
    const grandTotal = baseRental + missingDamageTotal;
    const balanceDue = Math.max(0, grandTotal - Number(order[0].advance_paid));

    await query(
      `UPDATE public.orders SET status = 'RETURNED_UNPAID', missing_damage_total = $1, grand_total = $2, balance_due = $3, updated_at = $4 WHERE id = $5`,
      [missingDamageTotal, grandTotal, balanceDue, new Date().toISOString(), id],
    );

    const updated = await query<any>('SELECT * FROM public.orders WHERE id = $1', [id]);
    return corsResponse({ ...updated[0], missingDamageTotal });
  } catch (e) {
    console.error(e);
    return corsResponse({ error: 'Internal server error' }, { status: 500 });
  }
}