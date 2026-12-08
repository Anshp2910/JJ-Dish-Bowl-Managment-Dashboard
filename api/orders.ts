import type { VercelRequest, VercelResponse } from '@vercel/node';
import { Pool } from 'pg';

let pool: Pool | null = null;

function getPool(): Pool {
  if (!pool) {
    const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.PRISMA_DATABASE_URL;
    if (!connectionString) {
      throw new Error('No database connection string found. Make sure Prisma Postgres is connected.');
    }
    pool = new Pool({
      connectionString,
      ssl: { rejectUnauthorized: false },
      max: 1,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
    });
  }
  return pool;
}

async function query<T>(text: string, params?: unknown[]): Promise<T[]> {
  const pool = getPool();
  const res = await pool.query(text, params);
  return res.rows as T[];
}

const LIVE_STATUSES = ['BOOKED', 'OUT_FOR_DELIVERY', 'RETURN_INSPECTION', 'OVERDUE', 'DISPATCHED'];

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

function mapInventory(r: any) {
  return {
    id: r.id, code: r.code, name: r.name,
    totalQty: Number(r.total_qty),
    availableQty: Number(r.available_qty),
    rentedPrice: Number(r.rented_price),
    missingCharge: Number(r.missing_charge),
    createdAt: r.created_at, updatedAt: r.updated_at,
  };
}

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

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const { method } = req;

  try {
    if (method === 'GET') {
      const rows = await query<any>('SELECT * FROM public.orders ORDER BY created_at DESC');
      const orders = await Promise.all(rows.map(mapOrder));
      res.json(orders);
    } else if (method === 'POST') {
      const body = req.body;
      const { customerId, customerAddress, orderDate, returnDate, advancePaid, orderNo: suppliedOrderNo } = body;
      const items: Array<{ inventoryId: string; rentedQty: number }> = Array.isArray(body.items) ? body.items : [];

      if (!customerId || !orderDate || !returnDate || items.length === 0) {
        return res.status(400).json({ error: 'Customer, dates and at least one item are required' });
      }
      if (new Date(returnDate).getTime() <= new Date(orderDate).getTime()) {
        return res.status(400).json({ error: 'Return date must be after the order date' });
      }

      const customer = await query<any>('SELECT * FROM public.customers WHERE id = $1', [customerId]);
      if (customer.length === 0) return res.status(400).json({ error: 'Customer not found' });
      const cust = customer[0];

      const durationDays = rentalDaysBetween(orderDate, returnDate);
      const seen = new Set<string>();
      const orderItems: any[] = [];
      let baseRentalTotal = 0;

      for (const line of items) {
        const inventoryId = String(line.inventoryId);
        if (seen.has(inventoryId)) {
          return res.status(400).json({ error: 'Same item added twice — adjust its quantity instead' });
        }
        seen.add(inventoryId);
        const inv = await query<any>('SELECT * FROM public.inventory WHERE id = $1', [inventoryId]);
        if (inv.length === 0) return res.status(400).json({ error: 'An inventory item could not be found' });
        const invRow = inv[0];
        const rentedQty = Math.floor(Number(line.rentedQty));
        if (!Number.isInteger(rentedQty) || rentedQty < 1) {
          return res.status(400).json({ error: `Enter a valid quantity for ${invRow.code}` });
        }
        if (rentedQty > Number(invRow.available_qty)) {
          return res.status(409).json({ error: `Only ${invRow.available_qty} pcs of ${invRow.code} available` });
        }
        const rentedPrice = Number(invRow.rented_price);
        baseRentalTotal += rentedQty * rentedPrice * durationDays;
        orderItems.push({
          inventoryId: invRow.id, inventoryCode: invRow.code, inventoryName: invRow.name,
          rentedPrice, rentedQty, returnedGoodQty: rentedQty, missingQty: 0,
          missingChargeRate: Number(invRow.missing_charge), addedMissingCharge: 0,
        });
      }

      const existingNos = await query<{ order_no: string }>('SELECT order_no FROM public.orders');
      const orderNo = String(suppliedOrderNo ?? '').trim().toUpperCase() ||
        generateOrderNo(existingNos.map((r) => r.order_no));
      const clash = await query('SELECT 1 FROM public.orders WHERE order_no = $1 LIMIT 1', [orderNo]);
      if (clash.length > 0) return res.status(409).json({ error: `Order number ${orderNo} is already used` });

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
             rented_qty, returned_good_qty, missing_qty, missing_charge_rate, added_missing_charge, rented_price)
           VALUES ($1, $2, $3, $4, $5, $5, 0, $6, 0, $7)`,
          [id, item.inventoryId, item.inventoryCode, item.inventoryName,
           item.rentedQty, item.missingChargeRate, item.rentedPrice],
        );
        await query(
          'UPDATE public.inventory SET available_qty = GREATEST(0, available_qty - $1), updated_at = $2 WHERE id = $3',
          [item.rentedQty, stamp, item.inventoryId],
        );
      }

      const order = {
        id, orderNo, customerId: cust.id, customerName: cust.name, customerPhone: cust.phone,
        customerAddress: String(customerAddress ?? '').trim() || cust.address,
        orderDate, returnDate, durationDays, status: 'BOOKED', items: orderItems,
        baseRentalTotal, missingDamageTotal: 0, grandTotal: baseRentalTotal,
        advancePaid: paid, balanceDue, createdAt: stamp, updatedAt: stamp,
      };
      res.json(order);
    } else {
      res.setHeader('Allow', ['GET', 'POST']);
      res.status(405).end(`Method ${method} Not Allowed`);
    }
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Internal server error' });
  }
}