import { NextRequest } from 'next/server';
import { query } from '@/lib/db';
import { corsResponse } from '@/lib/cors';
import { getAuthFromRequest, createUnauthorizedResponse } from '@/lib/auth-verify';

export async function GET(request: NextRequest) {
  const auth = await getAuthFromRequest(request);
  if (!auth) {
    return createUnauthorizedResponse();
  }

  try {
    const rows = await query<{ code: string; name: string; qty: number }>(
      `SELECT i.code, i.name, SUM(oi.rented_dish_qty + oi.rented_bowl_qty) AS qty
         FROM public.order_items oi JOIN public.inventory i ON i.id = oi.inventory_id
        GROUP BY i.code, i.name ORDER BY qty DESC LIMIT 6`,
    );
    const maxCount = Math.max(...rows.map((r) => Number(r.qty)), 1);
    return corsResponse(
      rows.map((r) => ({
        code: r.code,
        name: r.name,
        timesRented: Number(r.qty),
        percentage: (Number(r.qty) / maxCount) * 100,
      })),
    );
  } catch (e) {
    console.error(e);
    return corsResponse({ error: 'Internal server error' }, { status: 500 });
  }
}