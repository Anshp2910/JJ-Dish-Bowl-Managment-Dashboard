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
    const order = await query<any>('SELECT * FROM public.orders WHERE id = $1', [id]);
    if (order.length === 0) return corsResponse({ error: 'Order not found' }, { status: 404 });
    if (!['RETURN_INSPECTION', 'RETURNED_UNPAID', 'OVERDUE'].includes(order[0].status)) {
      return corsResponse({ error: 'Order is not ready for settlement' }, { status: 400 });
    }

    const stamp = new Date().toISOString();
    await query(
      `UPDATE public.orders SET status = 'SETTLED', balance_due = 0, advance_paid = grand_total, settled_at = $1, updated_at = $1 WHERE id = $2`,
      [stamp, id],
    );

    // Restock all items
    const items = await query<any>('SELECT * FROM public.order_items WHERE order_id = $1', [id]);
    for (const item of items) {
      const returnedGoodDishQty = Number(item.returned_good_dish_qty || 0);
      const returnedGoodBowlQty = Number(item.returned_good_bowl_qty || 0);
      if (returnedGoodDishQty > 0 || returnedGoodBowlQty > 0) {
        await query(
          `UPDATE public.inventory SET 
            dish_qty = GREATEST(0, dish_qty + $1), 
            bowl_qty = GREATEST(0, bowl_qty + $2), 
            updated_at = $3 
           WHERE id = $4`,
          [returnedGoodDishQty, returnedGoodBowlQty, new Date().toISOString(), item.inventory_id],
        );
      }
    }

    const updated = await query<any>('SELECT * FROM public.orders WHERE id = $1', [id]);
    return corsResponse({ ...updated[0], balanceDue: 0 });
  } catch (e) {
    console.error(e);
    return corsResponse({ error: 'Internal server error' }, { status: 500 });
  }
}