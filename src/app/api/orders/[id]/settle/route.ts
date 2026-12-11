import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const order = await query<any>('SELECT * FROM public.orders WHERE id = $1', [id]);
    if (order.length === 0) return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    if (!['RETURN_INSPECTION', 'RETURNED_UNPAID', 'OVERDUE'].includes(order[0].status)) {
      return NextResponse.json({ error: 'Order is not ready for settlement' }, { status: 400 });
    }

    const stamp = new Date().toISOString();
    await query(
      `UPDATE public.orders SET status = 'SETTLED', balance_due = 0, advance_paid = grand_total, settled_at = $1, updated_at = $1 WHERE id = $2`,
      [stamp, id],
    );

    const updated = await query<any>('SELECT * FROM public.orders WHERE id = $1', [id]);
    return NextResponse.json({ ...updated[0], balanceDue: 0 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}