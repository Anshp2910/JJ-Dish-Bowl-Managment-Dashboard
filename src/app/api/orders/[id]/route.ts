import { NextRequest } from 'next/server';
import { query } from '@/lib/db';
import { corsResponse } from '@/lib/cors';
import { getAuthFromRequest, createUnauthorizedResponse } from '@/lib/auth-verify';

async function loadOrderItems(orderId: string) {
  const rows = await query<any>(
    `SELECT oi.order_id, oi.inventory_id, oi.inventory_code, oi.inventory_name, oi.rented_qty,
            oi.returned_good_qty, oi.missing_qty, oi.missing_charge_rate, oi.added_missing_charge,
            oi.rented_price
       FROM public.order_items oi WHERE oi.order_id = $1`,
    [orderId],
  );
  return rows.map(mapOrderItem);
}

function mapOrderItem(r: any) {
  return {
    inventoryId: r.inventory_id, inventoryCode: r.inventory_code, inventoryName: r.inventory_name,
    rentedPrice: Number(r.rented_price), rentedQty: Number(r.rented_qty),
    returnedGoodQty: Number(r.returned_good_qty), missingQty: Number(r.missing_qty),
    missingChargeRate: Number(r.missing_charge_rate), addedMissingCharge: Number(r.added_missing_charge),
  };
}

async function mapOrder(r: any) {
  const items = await loadOrderItems(r.id);
  return {
    id: r.id, orderNo: r.order_no, customerId: r.customer_id,
    customerName: r.customer_name, customerPhone: r.customer_phone, customerAddress: r.customer_address,
    orderDate: r.order_date, returnDate: r.return_date, durationDays: Number(r.duration_days),
    status: r.status, items,
    baseRentalTotal: Number(r.base_rental_total), missingDamageTotal: Number(r.missing_damage_total),
    grandTotal: Number(r.grand_total), advancePaid: Number(r.advance_paid), balanceDue: Number(r.balance_due),
    settledAt: r.settled_at ?? undefined, createdAt: r.created_at, updatedAt: r.updated_at,
  };
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await getAuthFromRequest(request);
  if (!auth) {
    return createUnauthorizedResponse();
  }

  try {
    const { id } = await params;
    const row = await query<any>('SELECT * FROM public.orders WHERE id = $1', [id]);
    if (row.length === 0) return corsResponse({ error: 'Order not found' }, { status: 404 });
    const order = await mapOrder(row[0]);
    return corsResponse(order);
  } catch (e) {
    console.error(e);
    return corsResponse({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await getAuthFromRequest(request);
  if (!auth) {
    return createUnauthorizedResponse();
  }

  try {
    const { id } = await params;
    await query('DELETE FROM public.order_items WHERE order_id = $1', [id]);
    const result = await query('DELETE FROM public.orders WHERE id = $1 RETURNING id', [id]);
    if (result.length === 0) return corsResponse({ error: 'Order not found' }, { status: 404 });
    return corsResponse({ success: true });
  } catch (e) {
    console.error(e);
    return corsResponse({ error: 'Internal server error' }, { status: 500 });
  }
}