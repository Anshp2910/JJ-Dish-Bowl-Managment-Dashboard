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
    const inv = await query<{ total_qty: number; available_qty: number }>(
      'SELECT total_qty, available_qty FROM public.inventory',
    );
    let itemsOut = 0;
    let itemsAvailable = 0;
    let lowStockCount = 0;
    for (const i of inv) {
      itemsOut += Number(i.total_qty) - Number(i.available_qty);
      itemsAvailable += Number(i.available_qty);
      if (Number(i.available_qty) < Math.max(20, Number(i.total_qty) * 0.2)) lowStockCount += 1;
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