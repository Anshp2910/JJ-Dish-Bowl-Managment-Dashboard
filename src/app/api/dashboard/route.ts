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
    const orders = await query<{ status: string; balance_due: number; grand_total: number }>(
      'SELECT status, balance_due, grand_total FROM public.orders',
    );
    const inv = await query<{ dish_qty: number; bowl_qty: number }>(
      'SELECT dish_qty, bowl_qty FROM public.inventory',
    );
    const liveItems = await query<{ out_dish: string; out_bowl: string }>(
      `SELECT COALESCE(SUM(oi.rented_dish_qty), 0)::text AS out_dish,
              COALESCE(SUM(oi.rented_bowl_qty), 0)::text AS out_bowl
         FROM public.order_items oi
         JOIN public.orders o ON o.id = oi.order_id
        WHERE o.status IN ('BOOKED', 'OUT_FOR_DELIVERY', 'RETURN_INSPECTION', 'OVERDUE')`,
    );
    const itemsOut = Number(liveItems[0]?.out_dish ?? 0) + Number(liveItems[0]?.out_bowl ?? 0);
    let itemsAvailable = 0;
    let lowStockCount = 0;
    for (const i of inv) {
      const available = Number(i.dish_qty) + Number(i.bowl_qty);
      itemsAvailable += available;
      if (available < 20) lowStockCount += 1;
    }
    return corsResponse({
      totalRevenue: orders.reduce((s, o) => s + Number(o.grand_total), 0),
      activeOrdersOut: orders.filter((o) =>
        ['BOOKED', 'OUT_FOR_DELIVERY', 'DISPATCHED'].includes(o.status)
      ).length,
      pendingBalanceDues: orders
        .filter((o) => o.status !== 'SETTLED')
        .reduce((s, o) => s + Number(o.balance_due), 0),
      itemsOut,
      itemsAvailable,
      lowStockCount,
    });
  } catch (e) {
    console.error(e);
    return corsResponse({ error: 'Internal server error' }, { status: 500 });
  }
}