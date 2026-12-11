import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET() {
  try {
    const rows = await query<{ code: string; name: string; qty: number }>(
      `SELECT i.code, i.name, SUM(oi.rented_qty) AS qty
         FROM public.order_items oi JOIN public.inventory i ON i.id = oi.inventory_id
        GROUP BY i.code, i.name ORDER BY qty DESC LIMIT 6`,
    );
    const maxCount = Math.max(...rows.map((r) => Number(r.qty)), 1);
    return NextResponse.json(
      rows.map((r) => ({
        code: r.code,
        name: r.name,
        timesRented: Number(r.qty),
        percentage: (Number(r.qty) / maxCount) * 100,
      })),
    );
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}