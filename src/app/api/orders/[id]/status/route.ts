import { NextRequest } from 'next/server';
import { query } from '@/lib/db';
import { corsResponse } from '@/lib/cors';
import { getAuthFromRequest, createUnauthorizedResponse } from '@/lib/auth-verify';

const nextStatusMap: Record<string, string> = {
  BOOKED: 'OUT_FOR_DELIVERY',
  OUT_FOR_DELIVERY: 'RETURN_INSPECTION',
  OVERDUE: 'RETURN_INSPECTION',
};

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await getAuthFromRequest(request);
  if (!auth) {
    return createUnauthorizedResponse();
  }

  try {
    const { id } = await params;
    const order = await query<any>('SELECT * FROM public.orders WHERE id = $1', [id]);
    if (order.length === 0) return corsResponse({ error: 'Order not found' }, { status: 404 });
    const target = nextStatusMap[order[0].status];
    if (!target) return corsResponse({ error: 'This order cannot move forward from its current status' }, { status: 400 });
    const stamp = new Date().toISOString();
    await query(
      'UPDATE public.orders SET status = $1, updated_at = $2 WHERE id = $3',
      [target, stamp, id],
    );
    // Return simplified order with updated status
    return corsResponse({ ...order[0], status: target, updatedAt: stamp });
  } catch (e) {
    console.error(e);
    return corsResponse({ error: 'Internal server error' }, { status: 500 });
  }
}