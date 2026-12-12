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
    const rows = await query<any>(
      `SELECT * FROM public.loss_log ORDER BY recorded_at DESC`,
    );
    return corsResponse(rows.map((r) => ({
      id: r.id, orderId: r.order_id, orderNo: r.order_no,
      customerId: r.customer_id, customerName: r.customer_name,
      itemCode: r.item_code, itemName: r.item_name,
      missingQty: Number(r.missing_qty), missingChargeRate: Number(r.missing_charge_rate),
      totalLossAmount: Number(r.total_loss_amount), recordedAt: r.recorded_at,
    })));
  } catch (e) {
    console.error(e);
    return corsResponse({ error: 'Internal server error' }, { status: 500 });
  }
}