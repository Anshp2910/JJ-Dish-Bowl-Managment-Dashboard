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

    // Restocking already happened when the return inspection was recorded;
    // settlement only closes the money side.
    const updated = await query<any>('SELECT * FROM public.orders WHERE id = $1', [id]);
    return corsResponse({ ...updated[0], balanceDue: 0 });
  } catch (e) {
    console.error(e);
    return corsResponse({ error: 'Internal server error' }, { status: 500 });
  }
}