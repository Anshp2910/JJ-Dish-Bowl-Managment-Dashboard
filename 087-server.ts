// ===========================
// Jay Jalaram Rentals — REST API (Express + Postgres)
//   DATABASE_URL=postgresql://... npm run api
// All rows are mapped to camelCase JSON for the client.
// ===========================

import express from 'express';
import cors from 'cors';
import { Pool } from 'pg';
import 'dotenv/config';
import {
  buildSeedOrders,
  buildSeedInventory,
  buildSeedCustomers,
  buildSeedLossLog,
} from './src/seed';
import { generateOrderNo, rentalDaysBetween } from './src/lib/utils.ts';
import type { InventoryItem, Customer, RentalOrder, OrderItem, OrderStatus } from './src/types.ts';

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

// ----------------------------
// Helpers
// ----------------------------
const now = () => new Date().toISOString();

async function query<T>(text: string, params?: unknown[]): Promise<T[]> {
  const res = await pool.query(text, params);
  return res.rows as T[];
}

async function one<T>(text: string, params?: unknown[]): Promise<T | null> {
  const rows = await query<T>(text, params);
  return rows[0] ?? null;
}

interface InventoryRow {
  id: string;
  code: string;
  name: string;
  dish_qty: number;
  bowl_qty: number;
  combined_rate_per_pc: number;
  dish_missing_rate: number;
  bowl_missing_rate: number;
  created_at: string;
  updated_at: string;
}

interface CustomerRow {
  id: string;
  name: string;
  phone: string;
  address: string;
  created_at: string;
  updated_at: string;
}

interface OrderRow {
  id: string;
  order_no: string;
  customer_id: string;
  customer_name: string;
  customer_phone: string;
  customer_address: string;
  order_date: string;
  return_date: string;
  duration_days: number;
  status: string;
  base_rental_total: number;
  missing_damage_total: number;
  grand_total: number;
  advance_paid: number;
  balance_due: number;
  settled_at: string | null;
  created_at: string;
  updated_at: string;
}

interface OrderItemRow {
  order_id: string;
  inventory_id: string;
  inventory_code: string;
  inventory_name: string;
  rented_dish_qty: number;
  rented_bowl_qty: number;
  returned_good_dish_qty: number;
  returned_good_bowl_qty: number;
  missing_dish_qty: number;
  missing_bowl_qty: number;
  dish_missing_rate: number;
  bowl_missing_rate: number;
  added_missing_charge: number;
  combined_rate_per_pc: number;
}

interface LossLogRow {
  id: string;
  order_id: string;
  order_no: string;
  customer_id: string;
  customer_name: string;
  item_code: string;
  item_name: string;
  missing_dish_qty: number;
  missing_bowl_qty: number;
  dish_missing_rate: number;
  bowl_missing_rate: number;
  total_loss_amount: number;
  recorded_at: string;
}

const mapInventory = (r: InventoryRow): InventoryItem => ({
  id: r.id,
  code: r.code,
  name: r.name,
  dishQty: Number(r.dish_qty),
  bowlQty: Number(r.bowl_qty),
  combinedRatePerPc: Number(r.combined_rate_per_pc),
  dishMissingRate: Number(r.dish_missing_rate),
  bowlMissingRate: Number(r.bowl_missing_rate),
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

const mapCustomer = (r: CustomerRow): Customer => ({
  id: r.id,
  name: r.name,
  phone: r.phone,
  address: r.address,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

const mapOrderItem = (r: OrderItemRow): OrderItem => ({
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
});

async function loadOrderItems(orderId: string): Promise<OrderItem[]> {
  const rows = await query<OrderItemRow>(
    `SELECT oi.order_id, oi.inventory_id, oi.inventory_code, oi.inventory_name,
            oi.rented_dish_qty, oi.rented_bowl_qty, oi.returned_good_dish_qty, oi.returned_good_bowl_qty,
            oi.missing_dish_qty, oi.missing_bowl_qty, oi.dish_missing_rate, oi.bowl_missing_rate,
            oi.added_missing_charge, oi.combined_rate_per_pc
       FROM order_items oi WHERE oi.order_id = $1`,
    [orderId],
  );
  return rows.map(mapOrderItem);
}

async function mapOrder(r: OrderRow): Promise<RentalOrder> {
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
    status: r.status as OrderStatus,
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

const LIVE_STATUSES = ['BOOKED', 'OUT_FOR_DELIVERY', 'RETURN_INSPECTION', 'OVERDUE'];

// ----------------------------
// Inventory
// ----------------------------
app.get('/api/inventory', async (_req, res) => {
  const rows = await query<InventoryRow>('SELECT * FROM inventory ORDER BY code');
  res.json(rows.map(mapInventory));
});

app.post('/api/inventory', async (req, res) => {
  const { code, name, dishQty, bowlQty, combinedRatePerPc, dishMissingRate, bowlMissingRate } = req.body ?? {};
  if (!code || !name || !Number.isInteger(dishQty) || !Number.isInteger(bowlQty)) {
    return res.status(400).json({ error: 'Item code, name, dishQty and bowlQty are required' });
  }
  const clash = await query('SELECT 1 FROM inventory WHERE UPPER(code) = UPPER($1) LIMIT 1', [code]);
  if (clash.length > 0) return res.status(409).json({ error: `Item code ${code} already exists` });
  const id = `inv-${Date.now()}`;
  const stamp = now();
  await query(
    `INSERT INTO inventory (id, code, name, dish_qty, bowl_qty, combined_rate_per_pc, dish_missing_rate, bowl_missing_rate, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $9)`,
    [id, code, name, dishQty, bowlQty, combinedRatePerPc ?? 0, dishMissingRate ?? 0, bowlMissingRate ?? 0, stamp],
  );
  res.json({
    id,
    code,
    name,
    dishQty,
    bowlQty,
    combinedRatePerPc: combinedRatePerPc ?? 0,
    dishMissingRate: dishMissingRate ?? 0,
    bowlMissingRate: bowlMissingRate ?? 0,
    createdAt: stamp,
    updatedAt: stamp,
  });
});

app.patch('/api/inventory/:id', async (req, res) => {
  const { id } = req.params;
  const { code, name, dishQty, bowlQty, combinedRatePerPc, dishMissingRate, bowlMissingRate } = req.body ?? {};
  const current = await one<InventoryRow>('SELECT * FROM inventory WHERE id = $1', [id]);
  if (!current) return res.status(404).json({ error: 'Not found' });

  if (code !== undefined) {
    const clash = await query('SELECT 1 FROM inventory WHERE UPPER(code) = UPPER($1) AND id <> $2 LIMIT 1', [code, id]);
    if (clash.length > 0) return res.status(409).json({ error: `Item code ${code} already exists` });
  }

  const sets: string[] = [];
  const params: unknown[] = [];
  const push = (column: string, value: unknown) => {
    sets.push(`${column} = $${params.length + 1}`);
    params.push(value);
  };
  if (code !== undefined) push('code', code);
  if (name !== undefined) push('name', name);
  if (dishQty !== undefined) push('dish_qty', dishQty);
  if (bowlQty !== undefined) push('bowl_qty', bowlQty);
  if (combinedRatePerPc !== undefined) push('combined_rate_per_pc', combinedRatePerPc);
  if (dishMissingRate !== undefined) push('dish_missing_rate', dishMissingRate);
  if (bowlMissingRate !== undefined) push('bowl_missing_rate', bowlMissingRate);
  if (sets.length === 0) return res.status(400).json({ error: 'No fields to update' });
  push('updated_at', now());
  params.push(id);
  await query(`UPDATE inventory SET ${sets.join(', ')} WHERE id = $${params.length}`, params);
  const row = await one<InventoryRow>('SELECT * FROM inventory WHERE id = $1', [id]);
  res.json(mapInventory(row!));
});

app.delete('/api/inventory/:id', async (req, res) => {
  const { id } = req.params;
  const inUse = await query(
    `SELECT 1 FROM orders WHERE status = ANY($1) AND id IN (
       SELECT order_id FROM order_items WHERE inventory_id = $2
     ) LIMIT 1`,
    [LIVE_STATUSES, id],
  );
  if (inUse.length > 0) return res.status(409).json({ error: 'Item is out on an active order' });
  await query('DELETE FROM inventory WHERE id = $1', [id]);
  res.json({ ok: true });
});

// ----------------------------
// Customers
// ----------------------------
app.get('/api/customers', async (_req, res) => {
  const rows = await query<CustomerRow>('SELECT * FROM customers ORDER BY name');
  res.json(rows.map(mapCustomer));
});

app.post('/api/customers', async (req, res) => {
  const { name, phone, address } = req.body ?? {};
  if (!name?.trim() || !/^[6-9]\d{9}$/.test(String(phone ?? ''))) {
    return res.status(400).json({ error: 'Valid customer name and 10-digit mobile number are required' });
  }
  const existing = await one<CustomerRow>('SELECT * FROM customers WHERE phone = $1', [phone]);
  if (existing) return res.json(mapCustomer(existing));
  const id = `cust-${Date.now()}`;
  const stamp = now();
  await query(
    'INSERT INTO customers (id, name, phone, address, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $5)',
    [id, name.trim(), phone, address ?? '', stamp],
  );
  res.json({ id, name: name.trim(), phone, address: address ?? '', createdAt: stamp, updatedAt: stamp });
});

app.patch('/api/customers/:id', async (req, res) => {
  const { id } = req.params;
  const { name, phone, address } = req.body ?? {};
  const sets: string[] = [];
  const params: unknown[] = [];
  const push = (column: string, value: unknown) => {
    sets.push(`${column} = $${params.length + 1}`);
    params.push(value);
  };
  if (name !== undefined) {
    if (!name.trim()) return res.status(400).json({ error: 'Name cannot be empty' });
    push('name', name.trim());
  }
  if (phone !== undefined) {
    if (!/^[6-9]\d{9}$/.test(String(phone))) return res.status(400).json({ error: 'Enter a valid 10-digit mobile number' });
    const clash = await query('SELECT 1 FROM customers WHERE phone = $1 AND id <> $2 LIMIT 1', [phone, id]);
    if (clash.length > 0) return res.status(409).json({ error: 'Another customer already uses this mobile number' });
    push('phone', phone);
  }
  if (address !== undefined) push('address', address);
  if (sets.length === 0) return res.status(400).json({ error: 'No fields to update' });
  push('updated_at', now());
  params.push(id);
  await query(`UPDATE customers SET ${sets.join(', ')} WHERE id = $${params.length}`, params);
  const row = await one<CustomerRow>('SELECT * FROM customers WHERE id = $1', [id]);
  if (!row) return res.status(404).json({ error: 'Not found' });
  res.json(mapCustomer(row));
});

app.delete('/api/customers/:id', async (req, res) => {
  const { id } = req.params;
  const active = await query('SELECT 1 FROM orders WHERE customer_id = $1 AND status <> $2 LIMIT 1', [id, 'SETTLED']);
  if (active.length > 0) return res.status(409).json({ error: 'Customer has active orders' });
  await query('DELETE FROM customers WHERE id = $1', [id]);
  res.json({ ok: true });
});

// ----------------------------
// Orders
// ----------------------------
app.get('/api/orders', async (_req, res) => {
  const rows = await query<OrderRow>('SELECT * FROM orders ORDER BY created_at DESC');
  const orders = await Promise.all(rows.map(mapOrder));
  res.json(orders);
});

app.get('/api/orders/:id', async (req, res) => {
  const row = await one<OrderRow>('SELECT * FROM orders WHERE id = $1', [req.params.id]);
  if (!row) return res.status(404).json({ error: 'Not found' });
  res.json(await mapOrder(row));
});

app.post('/api/orders', async (req, res) => {
  const body = req.body ?? {};
  const { customerId, customerAddress, orderDate, returnDate, advancePaid, orderNo: suppliedOrderNo } = body;
  const items: Array<{ inventoryId: string; rentedDishQty: number; rentedBowlQty: number }> = Array.isArray(body.items) ? body.items : [];

  if (!customerId || !orderDate || !returnDate || items.length === 0) {
    return res.status(400).json({ error: 'Customer, dates and at least one item are required' });
  }
  if (new Date(returnDate).getTime() <= new Date(orderDate).getTime()) {
    return res.status(400).json({ error: 'Return date must be after the order date' });
  }

  const customer = await one<CustomerRow>('SELECT * FROM customers WHERE id = $1', [customerId]);
  if (!customer) return res.status(400).json({ error: 'Customer not found' });

  const durationDays = rentalDaysBetween(orderDate, returnDate);
  const seen = new Set<string>();
  const orderItems: OrderItem[] = [];
  let baseRentalTotal = 0;

  for (const line of items) {
    const inventoryId = String(line.inventoryId);
    if (seen.has(inventoryId)) {
      return res.status(400).json({ error: 'Same item added twice — adjust its quantity instead' });
    }
    seen.add(inventoryId);
    const inv = await one<InventoryRow>('SELECT * FROM inventory WHERE id = $1', [inventoryId]);
    if (!inv) return res.status(400).json({ error: 'An inventory item could not be found' });
    const rentedDishQty = Math.floor(Number(line.rentedDishQty) || 0);
    const rentedBowlQty = Math.floor(Number(line.rentedBowlQty) || 0);
    if (!Number.isInteger(rentedDishQty) || rentedDishQty < 0) {
      return res.status(400).json({ error: `Enter a valid dish quantity for ${inv.code}` });
    }
    if (!Number.isInteger(rentedBowlQty) || rentedBowlQty < 0) {
      return res.status(400).json({ error: `Enter a valid bowl quantity for ${inv.code}` });
    }
    if (rentedDishQty === 0 && rentedBowlQty === 0) {
      return res.status(400).json({ error: `At least one dish or bowl must be rented for ${inv.code}` });
    }
    if (rentedDishQty > Number(inv.dish_qty)) {
      return res.status(409).json({ error: `Only ${inv.dish_qty} dishes of ${inv.code} available` });
    }
    if (rentedBowlQty > Number(inv.bowl_qty)) {
      return res.status(409).json({ error: `Only ${inv.bowl_qty} bowls of ${inv.code} available` });
    }
    const combinedRatePerPc = Number(inv.combined_rate_per_pc);
    const dishMissingRate = Number(inv.dish_missing_rate);
    const bowlMissingRate = Number(inv.bowl_missing_rate);
    // Rental charge uses dish quantity only. Bowls are issued at ₹0 rental
    // and tracked for stock + separate missing-bowl penalty on return.
    const rowTotal = rentedDishQty * combinedRatePerPc * durationDays;
    baseRentalTotal += rowTotal;
    orderItems.push({
      inventoryId: inv.id,
      inventoryCode: inv.code,
      inventoryName: inv.name,
      combinedRatePerPc,
      rentedDishQty,
      rentedBowlQty,
      returnedGoodDishQty: rentedDishQty,
      returnedGoodBowlQty: rentedBowlQty,
      missingDishQty: 0,
      missingBowlQty: 0,
      dishMissingRate,
      bowlMissingRate,
      addedMissingCharge: 0,
    });
  }

  const orderNo = String(suppliedOrderNo ?? '').trim().toUpperCase() ||
    generateOrderNo((await query<{ order_no: string }>('SELECT order_no FROM orders')).map((r) => r.order_no));
  const clash = await query('SELECT 1 FROM orders WHERE order_no = $1 LIMIT 1', [orderNo]);
  if (clash.length > 0) return res.status(409).json({ error: `Order number ${orderNo} is already used` });

  const paid = Math.max(0, Math.min(Math.round(Number(advancePaid) || 0), baseRentalTotal));
  const balanceDue = baseRentalTotal - paid;
  const id = `ord-${Date.now()}`;
  const stamp = now();

  await query(
    `INSERT INTO orders (id, order_no, customer_id, customer_name, customer_phone, customer_address,
       order_date, return_date, duration_days, status, base_rental_total, missing_damage_total,
       grand_total, advance_paid, balance_due, settled_at, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'BOOKED', $10, 0, $10, $11, $12, NULL, $13, $13)`,
    [
      id, orderNo, customer.id, customer.name, customer.phone,
      String(customerAddress ?? '').trim() || customer.address,
      orderDate, returnDate, durationDays, baseRentalTotal, paid, balanceDue, stamp,
    ],
  );
  for (const item of orderItems) {
    await query(
      `INSERT INTO order_items (order_id, inventory_id, inventory_code, inventory_name,
         rented_dish_qty, rented_bowl_qty, returned_good_dish_qty, returned_good_bowl_qty,
         missing_dish_qty, missing_bowl_qty, dish_missing_rate, bowl_missing_rate, added_missing_charge, combined_rate_per_pc)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
      [id, item.inventoryId, item.inventoryCode, item.inventoryName,
       item.rentedDishQty, item.rentedBowlQty, item.returnedGoodDishQty, item.returnedGoodBowlQty,
       item.missingDishQty, item.missingBowlQty, item.dishMissingRate, item.bowlMissingRate, item.addedMissingCharge, item.combinedRatePerPc],
    );
    // Deduct from available stock
    if (item.rentedDishQty > 0) {
      await query(
        'UPDATE inventory SET dish_qty = GREATEST(0, dish_qty - $1), updated_at = $2 WHERE id = $3',
        [item.rentedDishQty, stamp, item.inventoryId],
      );
    }
    if (item.rentedBowlQty > 0) {
      await query(
        'UPDATE inventory SET bowl_qty = GREATEST(0, bowl_qty - $1), updated_at = $2 WHERE id = $3',
        [item.rentedBowlQty, stamp, item.inventoryId],
      );
    }
  }

  const order: RentalOrder = {
    id,
    orderNo,
    customerId: customer.id,
    customerName: customer.name,
    customerPhone: customer.phone,
    customerAddress: String(customerAddress ?? '').trim() || customer.address,
    orderDate,
    returnDate,
    durationDays,
    status: 'BOOKED',
    items: orderItems,
    baseRentalTotal,
    missingDamageTotal: 0,
    grandTotal: baseRentalTotal,
    advancePaid: paid,
    balanceDue,
    createdAt: stamp,
    updatedAt: stamp,
  };
  res.json(order);
});

/** Booked → Dispatched / Out → Return Inspection */
app.patch('/api/orders/:id/status', async (req, res) => {
  const { id } = req.params;
  const { status } = req.body ?? {};
  const row = await one<OrderRow>('SELECT * FROM orders WHERE id = $1', [id]);
  if (!row) return res.status(404).json({ error: 'Not found' });

  const transitions: Record<string, string> = {
    BOOKED: 'OUT_FOR_DELIVERY',
    OUT_FOR_DELIVERY: 'RETURN_INSPECTION',
    OVERDUE: 'RETURN_INSPECTION',
  };
  const target = transitions[row.status];
  if (!target || status !== target) {
    return res.status(409).json({
      error: target
        ? `This order can only move to ${target} next`
        : 'This order cannot move forward from its current status',
    });
  }
  const stamp = now();
  await query('UPDATE orders SET status = $1, updated_at = $2 WHERE id = $3', [target, stamp, id]);
  res.json({ id, status: target, updatedAt: stamp });
});

/** Confirm the return inspection: restock good pcs, charge missing pcs, log losses. */
app.post('/api/orders/:id/return', async (req, res) => {
  const { id } = req.params;
  const returnDetails: Array<{ inventoryId: string; returnedGoodDishQty: number; returnedGoodBowlQty: number }> =
    Array.isArray(req.body?.returnDetails) ? req.body.returnDetails : [];

  const order = await one<OrderRow>('SELECT * FROM orders WHERE id = $1', [id]);
  if (!order) return res.status(404).json({ error: 'Not found' });
  if (order.status === 'SETTLED' || order.status === 'RETURNED_UNPAID') {
    return res.json(await mapOrder(order)); // idempotent
  }
  if (!LIVE_STATUSES.includes(order.status)) {
    return res.status(409).json({ error: 'This order has already been inspected and confirmed' });
  }

  const items = await loadOrderItems(id);
  const stamp = now();
  let missingDamageTotal = 0;

  for (const item of items) {
    const detail = returnDetails.find((r) => r.inventoryId === item.inventoryId);
    const returnedGoodDish = Math.min(Math.max(detail?.returnedGoodDishQty ?? item.rentedDishQty, 0), item.rentedDishQty);
    const returnedGoodBowl = Math.min(Math.max(detail?.returnedGoodBowlQty ?? item.rentedBowlQty, 0), item.rentedBowlQty);
    const missingDish = item.rentedDishQty - returnedGoodDish;
    const missingBowl = item.rentedBowlQty - returnedGoodBowl;
    const dishMissingCharge = missingDish * item.dishMissingRate;
    const bowlMissingCharge = missingBowl * item.bowlMissingRate;
    const addedMissingCharge = dishMissingCharge + bowlMissingCharge;
    missingDamageTotal += addedMissingCharge;

    await query(
      `UPDATE order_items SET
         returned_good_dish_qty = $1, returned_good_bowl_qty = $2,
         missing_dish_qty = $3, missing_bowl_qty = $4, added_missing_charge = $5
       WHERE order_id = $6 AND inventory_id = $7`,
      [returnedGoodDish, returnedGoodBowl, missingDish, missingBowl, addedMissingCharge, id, item.inventoryId],
    );
    // Restock only returned good pieces
    if (returnedGoodDish > 0) {
      await query(
        'UPDATE inventory SET dish_qty = LEAST(dish_qty + $1, dish_qty + $1), updated_at = $2 WHERE id = $3',
        [returnedGoodDish, stamp, item.inventoryId],
      );
    }
    if (returnedGoodBowl > 0) {
      await query(
        'UPDATE inventory SET bowl_qty = LEAST(bowl_qty + $1, bowl_qty + $1), updated_at = $2 WHERE id = $3',
        [returnedGoodBowl, stamp, item.inventoryId],
      );
    }
    if (missingDish > 0 || missingBowl > 0) {
      await query(
        `INSERT INTO loss_log (id, order_id, order_no, customer_id, customer_name,
           item_code, item_name, missing_dish_qty, missing_bowl_qty, dish_missing_rate, bowl_missing_rate, total_loss_amount, recorded_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
        [`loss-${id}-${item.inventoryId}`, id, order.order_no, order.customer_id, order.customer_name,
         item.inventoryCode, item.inventoryName, missingDish, missingBowl, item.dishMissingRate, item.bowlMissingRate, addedMissingCharge, stamp],
      );
    }
  }

  const grandTotal = Number(order.base_rental_total) + missingDamageTotal;
  const balanceDue = Math.max(0, grandTotal - Number(order.advance_paid));
  await query(
    `UPDATE orders SET missing_damage_total = $1, grand_total = $2, balance_due = $3,
       status = 'RETURNED_UNPAID', updated_at = $4 WHERE id = $5`,
    [missingDamageTotal, grandTotal, balanceDue, stamp, id],
  );

  const updated = await one<OrderRow>('SELECT * FROM orders WHERE id = $1', [id]);
  res.json(await mapOrder(updated!));
});

/** Collect the remaining balance and settle the order. */
app.post('/api/orders/:id/settle', async (req, res) => {
  const { id } = req.params;
  const order = await one<OrderRow>('SELECT * FROM orders WHERE id = $1', [id]);
  if (!order) return res.status(404).json({ error: 'Not found' });
  if (order.status !== 'RETURNED_UNPAID') {
    return res.status(409).json({ error: 'Only returned (unpaid) orders can be settled' });
  }
  const stamp = now();
  await query(
    'UPDATE orders SET balance_due = 0, status = $1, settled_at = $2, updated_at = $2 WHERE id = $3',
    ['SETTLED', stamp, id],
  );
  const updated = await one<OrderRow>('SELECT * FROM orders WHERE id = $1', [id]);
  res.json(await mapOrder(updated!));
});

// ----------------------------
// Seed — loads the sample dataset when tables are empty
// ----------------------------
app.post('/api/seed', async (_req, res) => {
  const [{ count: customerCount }] = await query<{ count: string }>('SELECT COUNT(*)::text AS count FROM customers');
  if (Number(customerCount) > 0) {
    return res.json({ seeded: false, message: 'Database already has data — seed skipped' });
  }

  const customers = buildSeedCustomers();
  const orders = buildSeedOrders();
  const inventory = buildSeedInventory(orders);
  const lossLog = buildSeedLossLog(orders);

  for (const inv of inventory) {
    await query(
      `INSERT INTO inventory (id, code, name, dish_qty, bowl_qty, combined_rate_per_pc, dish_missing_rate, bowl_missing_rate, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $9)`,
      [inv.id, inv.code, inv.name, inv.dishQty, inv.bowlQty, inv.combinedRatePerPc, inv.dishMissingRate, inv.bowlMissingRate, inv.createdAt],
    );
  }
  for (const c of customers) {
    await query(
      'INSERT INTO customers (id, name, phone, address, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $5)',
      [c.id, c.name, c.phone, c.address, c.createdAt],
    );
  }
  for (const o of orders) {
    await query(
      `INSERT INTO orders (id, order_no, customer_id, customer_name, customer_phone, customer_address,
         order_date, return_date, duration_days, status, base_rental_total, missing_damage_total,
         grand_total, advance_paid, balance_due, settled_at, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $17)`,
      [o.id, o.orderNo, o.customerId, o.customerName, o.customerPhone, o.customerAddress,
       o.orderDate, o.returnDate, o.durationDays, o.status, o.baseRentalTotal, o.missingDamageTotal,
       o.grandTotal, o.advancePaid, o.balanceDue, o.settledAt ?? null, o.createdAt],
    );
    for (const item of o.items) {
      await query(
        `INSERT INTO order_items (order_id, inventory_id, inventory_code, inventory_name,
           rented_dish_qty, rented_bowl_qty, returned_good_dish_qty, returned_good_bowl_qty,
           missing_dish_qty, missing_bowl_qty, dish_missing_rate, bowl_missing_rate, added_missing_charge, combined_rate_per_pc)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
        [o.id, item.inventoryId, item.inventoryCode, item.inventoryName,
         item.rentedDishQty, item.rentedBowlQty, item.returnedGoodDishQty, item.returnedGoodBowlQty,
         item.missingDishQty, item.missingBowlQty, item.dishMissingRate, item.bowlMissingRate, item.addedMissingCharge, item.combinedRatePerPc],
      );
    }
  }
  for (const l of lossLog) {
    await query(
      `INSERT INTO loss_log (id, order_id, order_no, customer_id, customer_name,
         item_code, item_name, missing_dish_qty, missing_bowl_qty, dish_missing_rate, bowl_missing_rate, total_loss_amount, recorded_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
      [l.id, l.orderId, l.orderNo, l.customerId, l.customerName, l.itemCode, l.itemName,
       l.missingDishQty, l.missingBowlQty, l.dishMissingRate, l.bowlMissingRate, l.totalLossAmount, l.recordedAt],
    );
  }
  res.json({ seeded: true, message: 'Sample dataset loaded' });
});

// ----------------------------
// Computed views
// ----------------------------
app.get('/api/dashboard', async (_req, res) => {
  const orders = await query<{ status: string; balance_due: number; grand_total: number }>(
    'SELECT status, balance_due, grand_total FROM orders',
  );
  const inv = await query<{ dish_qty: number; bowl_qty: number }>(
    'SELECT dish_qty, bowl_qty FROM inventory',
  );
  let itemsOut = 0;
  let itemsAvailable = 0;
  let lowStockCount = 0;
  for (const i of inv) {
    // Note: we don't have total owned here, so we approximate low stock based on available
    itemsAvailable += Number(i.dish_qty) + Number(i.bowl_qty);
    // itemsOut would need to be computed from orders, skip for dashboard
    if (Number(i.dish_qty) < 20 || Number(i.bowl_qty) < 20) lowStockCount += 1;
  }
  // Compute itemsOut from live orders
  const liveOrders = await query<OrderRow>("SELECT * FROM orders WHERE status = ANY($1)", [LIVE_STATUSES]);
  for (const o of liveOrders) {
    const oi = await loadOrderItems(o.id);
    for (const item of oi) {
      itemsOut += item.rentedDishQty + item.rentedBowlQty;
    }
  }
  res.json({
    totalRevenue: orders.reduce((s, o) => s + Number(o.grand_total), 0),
    activeOrdersOut: orders.filter((o) => o.status === 'BOOKED' || o.status === 'OUT_FOR_DELIVERY' || o.status === 'DISPATCHED').length,
    pendingBalanceDues: orders
      .filter((o) => o.status !== 'SETTLED')
      .reduce((s, o) => s + Number(o.balance_due), 0),
    itemsOut,
    itemsAvailable,
    lowStockCount,
  });
});

app.get('/api/top-rented', async (_req, res) => {
  const rows = await query<{ code: string; name: string; qty: number }>(
    `SELECT i.code, i.name, SUM(oi.rented_dish_qty + oi.rented_bowl_qty) AS qty
       FROM order_items oi JOIN inventory i ON i.id = oi.inventory_id
      GROUP BY i.code, i.name ORDER BY qty DESC LIMIT 6`,
  );
  const maxCount = Math.max(...rows.map((r) => Number(r.qty)), 1);
  res.json(
    rows.map((r) => ({
      code: r.code,
      name: r.name,
      timesRented: Number(r.qty),
      percentage: (Number(r.qty) / maxCount) * 100,
    })),
  );
});

app.get('/api/loss-log', async (_req, res) => {
  const rows = await query<LossLogRow>('SELECT * FROM loss_log ORDER BY recorded_at DESC');
  res.json(
    rows.map((r) => ({
      id: r.id,
      orderId: r.order_id,
      orderNo: r.order_no,
      customerId: r.customer_id,
      customerName: r.customer_name,
      itemCode: r.item_code,
      itemName: r.item_name,
      missingDishQty: Number(r.missing_dish_qty),
      missingBowlQty: Number(r.missing_bowl_qty),
      dishMissingRate: Number(r.dish_missing_rate),
      bowlMissingRate: Number(r.bowl_missing_rate),
      totalLossAmount: Number(r.total_loss_amount),
      recordedAt: r.recorded_at,
    })),
  );
});

// ----------------------------
// Start
// ----------------------------
const PORT = Number(process.env.PORT) || 3001;

if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`Jay Jalaram API running on http://localhost:${PORT}`);
  });
}

export default app;
