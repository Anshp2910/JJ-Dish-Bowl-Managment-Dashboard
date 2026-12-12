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
    const returnDetails: Array<{ inventoryId: string; returnedGoodDishQty: number; returnedGoodBowlQty: number }> = Array.isArray(body.returnDetails) ? body.returnDetails : [];
    if (returnDetails.length === 0) {
      return corsResponse({ error: 'At least one item return is required' }, { status: 400 });
    }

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
      
      const returnedGoodDishQty = Math.max(0, Math.min(Math.floor(Number(detail.returnedGoodDishQty) || 0), Number(invItem.rented_dish_qty)));
      const returnedGoodBowlQty = Math.max(0, Math.min(Math.floor(Number(detail.returnedGoodBowlQty) || 0), Number(invItem.rented_bowl_qty)));
      const missingDishQty = Number(invItem.rented_dish_qty) - returnedGoodDishQty;
      const missingBowlQty = Number(invItem.rented_bowl_qty) - returnedGoodBowlQty;
      const addedMissingCharge = (missingDishQty * Number(invItem.dish_missing_rate)) + (missingBowlQty * Number(invItem.bowl_missing_rate));
      missingDamageTotal += addedMissingCharge;

      await query(
        `UPDATE public.order_items SET returned_good_dish_qty = $1, returned_good_bowl_qty = $2, missing_dish_qty = $3, missing_bowl_qty = $4, added_missing_charge = $5 WHERE order_id = $6 AND inventory_id = $7`,
        [returnedGoodDishQty, returnedGoodBowlQty, missingDishQty, missingBowlQty, addedMissingCharge, id, detail.inventoryId],
      );
      
      if (returnedGoodDishQty > 0 || returnedGoodBowlQty > 0) {
        await query(
          `UPDATE public.inventory SET 
            dish_qty = GREATEST(0, dish_qty + $1), 
            bowl_qty = GREATEST(0, bowl_qty + $2), 
            updated_at = $3 
           WHERE id = $4`,
          [returnedGoodDishQty, returnedGoodBowlQty, new Date().toISOString(), detail.inventoryId],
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