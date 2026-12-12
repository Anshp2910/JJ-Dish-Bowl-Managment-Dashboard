import { NextRequest } from 'next/server';
import { query } from '@/lib/db';
import { corsResponse } from '@/lib/cors';
import { getAuthFromRequest, createUnauthorizedResponse } from '@/lib/auth-verify';

// Helper functions
function rentalDaysBetween(start: string, end: string): number {
  const startDate = new Date(start);
  const endDate = new Date(end);
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.max(1, Math.ceil((endDate.getTime() - startDate.getTime()) / msPerDay));
}

function generateOrderNo(existing: string[]): string {
  let max = 0;
  for (const no of existing) {
    const match = no.match(/^ORD-(\d+)$/);
    if (match) {
      const num = parseInt(match[1], 10);
      if (num > max) max = num;
    }
  }
  return `ORD-${max + 1}`;
}

async function loadOrderItems(orderId: string) {
  const rows = await query<any>(
    `SELECT oi.order_id, oi.inventory_id, oi.inventory_code, oi.inventory_name, 
            oi.rented_dish_qty, oi.rented_bowl_qty, 
            oi.returned_good_dish_qty, oi.returned_good_bowl_qty,
            oi.missing_dish_qty, oi.missing_bowl_qty, 
            oi.dish_missing_rate, oi.bowl_missing_rate, 
            oi.added_missing_charge, oi.combined_rate_per_pc
       FROM public.order_items oi WHERE oi.order_id = $1`,
    [orderId],
  );
  return rows.map(mapOrderItem);
}

function mapOrderItem(r: any) {
  return {
    inventoryId: r.inventory_id, 
    inventoryCode: r.inventory_code, 
    inventoryName: r.inventory_name,
    combinedRatePerPc: Number(r.combined_rate_per_pc),
    rentedDishQty: Number(r.rented_dish_qty),
    rentedBowlQty: Number(r.rented_bowl_qty),
    returnedGoodDishQty: Number(r.returned_good_dish_qty),
    returnedGoodBowlQty: Number(r.returned_good_bowl_qty),
    missingDishQty: Number(r.missing_dish_qty),
    missingBowlQty: Number(r.missing_bowl_qty),
    dishMissingRate: Number(r.dish_missing_rate),
    bowlMissingRate: Number(r.bowl_missing_rate),
    addedMissingCharge: Number(r.added_missing_charge),
  };
}

async function mapOrder(r: any) {
  const items = await loadOrderItems(r.id);
  return {
    id: r.id, 
    orderNo: r.order_no, 
    customerId: r.customer_id,
    customerName: r.customer_name, 
    customerPhone: r.customer_phone, 
    customerAddress: r.customer_address,
    orderDate: r.order_date, 
    returnDate: r.return_date, 
    durationDays: Number(r.duration_days),
    status: r.status, 
    items,
    baseRentalTotal: Number(r.base_rental_total), 
    missingDamageTotal: Number(r.missing_damage_total),
    grandTotal: Number(r.grand_total), 
    advancePaid: Number(r.advance_paid), 
    balanceDue: Number(r.balance_due),
    settledAt: r.settled_at ?? undefined, 
    createdAt: r.created_at, 
    updatedAt: r.updated_at,
  };
}

export async function GET(request: NextRequest) {
  const auth = await getAuthFromRequest(request);
  if (!auth) {
    return createUnauthorizedResponse();
  }

  try {
    const rows = await query<any>('SELECT * FROM public.orders ORDER BY created_at DESC');
    const orders = await Promise.all(rows.map(mapOrder));
    return corsResponse(orders);
  } catch (e) {
    console.error(e);
    return corsResponse({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) {
    return createUnauthorizedResponse();
  }

  try {
    const body = await req.json();
    const { customerId, customerAddress, orderDate, returnDate, advancePaid, orderNo: suppliedOrderNo } = body;
    const items: Array<{ inventoryId: string; rentedDishQty: number; rentedBowlQty: number }> = Array.isArray(body.items) ? body.items : [];

    if (!customerId || !orderDate || !returnDate || items.length === 0) {
      return corsResponse({ error: 'Customer, dates and at least one item are required' }, { status: 400 });
    }
    if (new Date(returnDate).getTime() <= new Date(orderDate).getTime()) {
      return corsResponse({ error: 'Return date must be after the order date' }, { status: 400 });
    }

    const customer = await query<any>('SELECT * FROM public.customers WHERE id = $1', [customerId]);
    if (customer.length === 0) return corsResponse({ error: 'Customer not found' }, { status: 400 });
    const cust = customer[0];

    const durationDays = rentalDaysBetween(orderDate, returnDate);
    const seen = new Set<string>();
    const orderItems: any[] = [];
    let baseRentalTotal = 0;

    for (const line of items) {
      const inventoryId = String(line.inventoryId);
      if (seen.has(inventoryId)) {
        return corsResponse({ error: 'Same item added twice — adjust its quantity instead' }, { status: 400 });
      }
      seen.add(inventoryId);
      const inv = await query<any>('SELECT * FROM public.inventory WHERE id = $1', [inventoryId]);
      if (inv.length === 0) return corsResponse({ error: 'An inventory item could not be found' }, { status: 400 });
      const invRow = inv[0];
      
      const rentedDishQty = Math.floor(Number(line.rentedDishQty || 0));
      const rentedBowlQty = Math.floor(Number(line.rentedBowlQty || 0));
      
      if (!Number.isInteger(rentedDishQty) || rentedDishQty < 0 || !Number.isInteger(rentedBowlQty) || rentedBowlQty < 0) {
        return corsResponse({ error: 'Enter valid quantities for dishes and bowls' }, { status: 400 });
      }
      
      if (rentedDishQty === 0 && rentedBowlQty === 0) {
        return corsResponse({ error: 'At least one dish or bowl must be rented' }, { status: 400 });
      }
      
      // Check available stock
      const availableDishQty = Number(invRow.dish_qty) - Number(invRow.available_dish_qty || 0);
      const availableBowlQty = Number(invRow.bowl_qty) - Number(invRow.available_bowl_qty || 0);
      
      // For now, we'll check total available since we don't have separate available tracking yet
      const totalAvailable = (Number(invRow.dish_qty) - Number(invRow.dish_qty) + Number(invRow.bowl_qty) - Number(invRow.bowl_qty)) || 0;
      
      // Check dish availability
      if (Number(line.rentedDishQty) > Number(invRow.dish_qty)) {
        return corsResponse({ error: `Only ${invRow.dish_qty} dishes of ${invRow.code} available` }, { status: 409 });
      }
      if (Number(line.rentedBowlQty) > Number(invRow.bowl_qty)) {
        return corsResponse({ error: `Only ${invRow.bowl_qty} bowls of ${invRow.code} available` }, { status: 409 });
      }

      const rentedPrice = Number(invRow.combined_rate_per_pc);
      const totalRentedQty = rentedDishQty + rentedBowlQty;
      baseRentalTotal += totalRentedQty * rentedPrice * durationDays;
      
      orderItems.push({
        inventoryId: invRow.id, 
        inventoryCode: invRow.code, 
        inventoryName: invRow.name,
        combinedRatePerPc: Number(invRow.combined_rate_per_pc),
        rentedDishQty,
        rentedBowlQty,
        returnedGoodDishQty: 0,
        returnedGoodBowlQty: 0,
        missingDishQty: 0,
        missingBowlQty: 0,
        dishMissingRate: Number(invRow.dish_missing_rate),
        bowlMissingRate: Number(invRow.bowl_missing_rate),
        addedMissingCharge: 0,
      });
    }

    const existingNos = await query<{ order_no: string }>('SELECT order_no FROM public.orders');
    const orderNo = String(suppliedOrderNo ?? '').trim().toUpperCase() ||
      generateOrderNo(existingNos.map((r) => r.order_no));
    const clash = await query('SELECT 1 FROM public.orders WHERE order_no = $1 LIMIT 1', [orderNo]);
    if (clash.length > 0) return corsResponse({ error: `Order number ${orderNo} is already used` }, { status: 409 });

    const paid = Math.max(0, Math.min(Math.round(Number(advancePaid) || 0), baseRentalTotal));
    const balanceDue = baseRentalTotal - paid;
    const id = `ord-${Date.now()}`;
    const stamp = new Date().toISOString();

    await query(
      `INSERT INTO public.orders (id, order_no, customer_id, customer_name, customer_phone, customer_address,
         order_date, return_date, duration_days, status, base_rental_total, missing_damage_total,
         grand_total, advance_paid, balance_due, settled_at, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'BOOKED', $10, 0, $10, $11, $12, NULL, $13, $13)`,
      [id, orderNo, cust.id, cust.name, cust.phone,
       String(customerAddress ?? '').trim() || cust.address,
       orderDate, returnDate, durationDays, baseRentalTotal, paid, balanceDue, stamp],
    );
    
    for (const item of orderItems) {
      await query(
        `INSERT INTO public.order_items (order_id, inventory_id, inventory_code, inventory_name,
           rented_dish_qty, rented_bowl_qty, returned_good_dish_qty, returned_good_bowl_qty,
           missing_dish_qty, missing_bowl_qty, dish_missing_rate, bowl_missing_rate, 
           added_missing_charge, combined_rate_per_pc)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
        [id, item.inventoryId, item.inventoryCode, item.inventoryName,
         item.rentedDishQty, item.rentedBowlQty, 0, 0, 0, 0,
         item.dishMissingRate, item.bowlMissingRate, 0, item.combinedRatePerPc],
      );
    }

    // Update inventory available quantities
    for (const item of orderItems) {
      await query(
        'UPDATE public.inventory SET dish_qty = GREATEST(0, dish_qty - $1), bowl_qty = GREATEST(0, bowl_qty - $2), updated_at = $3 WHERE id = $4',
        [item.rentedDishQty, item.rentedBowlQty, stamp, item.inventoryId],
      );
    }

    const order = {
      id, orderNo, customerId: cust.id, customerName: cust.name, customerPhone: cust.phone,
      customerAddress: String(customerAddress ?? '').trim() || cust.address,
      orderDate, returnDate, durationDays, status: 'BOOKED', items: orderItems,
      baseRentalTotal, missingDamageTotal: 0, grandTotal: baseRentalTotal,
      advancePaid: paid, balanceDue, createdAt: stamp, updatedAt: stamp,
    };
    return corsResponse(order);
  } catch (e) {
    console.error(e);
    return corsResponse({ error: 'Internal server error' }, { status: 500 });
  }
}