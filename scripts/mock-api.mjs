/**
 * In-memory mock of the Jay Jalaram API — same routes/contract as server.ts,
 * no Postgres required. Used for local development and browser-based testing:
 *   npx tsx scripts/mock-api.mjs        (or: npm run mock:api)
 */
import { createServer } from 'node:http';
import {
  buildSeedInventory,
  buildSeedCustomers,
  buildSeedOrders,
  buildSeedLossLog,
} from '../src/seed.ts';
import { generateOrderNo, rentalDaysBetween, isValidPhone } from '../src/lib/utils.ts';

const now = () => new Date().toISOString();

let inventory = buildSeedInventory(buildSeedOrders());
const seedOrders = buildSeedOrders();
let customers = buildSeedCustomers();
let orders = seedOrders.map((o) => ({ ...o, items: o.items.map((i) => ({ ...i })) }));
let lossLog = buildSeedLossLog(seedOrders);

const LIVE = ['BOOKED', 'OUT_FOR_DELIVERY', 'RETURN_INSPECTION', 'OVERDUE'];

function effectiveStatus(o) {
  if (o.status === 'BOOKED' || o.status === 'OUT_FOR_DELIVERY') {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (new Date(o.returnDate) < today) return 'OVERDUE';
  }
  return o.status;
}

function json(res, status, body) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,PATCH,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(JSON.stringify(body));
}

function readBody(req) {
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (chunk) => { raw += chunk; });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve({});
      }
    });
  });
}

const server = createServer(async (req, res) => {
  if (req.method === 'OPTIONS') return json(res, 204, {});
  const url = new URL(req.url, 'http://localhost');
  const path = url.pathname;
  const body = await readBody(req);

  try {
    // ---- inventory ----
    if (path === '/api/inventory' && req.method === 'GET') {
      return json(res, 200, inventory);
    }
    if (path === '/api/inventory' && req.method === 'POST') {
      const code = String(body.code || '').toUpperCase();
      if (!code || !body.name || !Number.isInteger(body.totalQty)) {
        return json(res, 400, { error: 'Item code, name and valid total quantity are required' });
      }
      if (inventory.some((i) => i.code.toUpperCase() === code)) {
        return json(res, 409, { error: `Item code ${code} already exists` });
      }
      const stamp = now();
      const item = {
        id: `inv-${Date.now()}`, code, name: body.name, totalQty: body.totalQty,
        availableQty: body.totalQty, rentedPrice: body.rentedPrice || 0,
        missingCharge: body.missingCharge || 0, createdAt: stamp, updatedAt: stamp,
      };
      inventory.push(item);
      return json(res, 200, item);
    }
    const invMatch = path.match(/^\/api\/inventory\/([\w-]+)$/);
    if (invMatch) {
      const id = invMatch[1];
      const item = inventory.find((i) => i.id === id);
      if (!item) return json(res, 404, { error: 'Not found' });
      if (req.method === 'PATCH') {
        const out = item.totalQty - item.availableQty;
        if (body.totalQty !== undefined && body.totalQty < out) {
          return json(res, 409, { error: `Cannot reduce total below ${out} pcs out on rent` });
        }
        if (body.code !== undefined && inventory.some((i) => i.id !== id && i.code.toUpperCase() === String(body.code).toUpperCase())) {
          return json(res, 409, { error: 'Item code already exists' });
        }
        Object.assign(item, body, { availableQty: body.totalQty !== undefined ? body.totalQty - out : item.availableQty, updatedAt: now() });
        return json(res, 200, item);
      }
      if (req.method === 'DELETE') {
        const inUse = orders.some((o) => effectiveStatus(o) !== 'SETTLED' && o.items.some((i) => i.inventoryId === id));
        if (inUse) return json(res, 409, { error: 'Item is out on an active order' });
        inventory = inventory.filter((i) => i.id !== id);
        return json(res, 200, { ok: true });
      }
    }

    // ---- customers ----
    if (path === '/api/customers' && req.method === 'GET') return json(res, 200, customers);
    if (path === '/api/customers' && req.method === 'POST') {
      const existing = customers.find((c) => c.phone === String(body.phone || ''));
      if (existing) return json(res, 200, existing);
      if (!body.name?.trim() || !isValidPhone(String(body.phone || ''))) {
        return json(res, 400, { error: 'Valid customer name and 10-digit mobile number are required' });
      }
      const stamp = now();
      const customer = { id: `cust-${Date.now()}`, name: body.name.trim(), phone: body.phone, address: body.address || '', createdAt: stamp, updatedAt: stamp };
      customers.push(customer);
      return json(res, 200, customer);
    }
    const custMatch = path.match(/^\/api\/customers\/([\w-]+)$/);
    if (custMatch) {
      const id = custMatch[1];
      const customer = customers.find((c) => c.id === id);
      if (!customer) return json(res, 404, { error: 'Not found' });
      if (req.method === 'PATCH') {
        if (body.phone !== undefined && customers.some((c) => c.id !== id && c.phone === body.phone)) {
          return json(res, 409, { error: 'Another customer already uses this mobile number' });
        }
        Object.assign(customer, body, { updatedAt: now() });
        return json(res, 200, customer);
      }
      if (req.method === 'DELETE') {
        const active = orders.some((o) => o.customerId === id && effectiveStatus(o) !== 'SETTLED');
        if (active) return json(res, 409, { error: 'Customer has active orders' });
        customers = customers.filter((c) => c.id !== id);
        return json(res, 200, { ok: true });
      }
    }

    // ---- orders ----
    if (path === '/api/orders' && req.method === 'GET') return json(res, 200, orders);
    if (path === '/api/orders' && req.method === 'POST') {
      const { customerId, customerAddress, orderDate, returnDate, advancePaid } = body;
      const items = Array.isArray(body.items) ? body.items : [];
      if (!customerId || !orderDate || !returnDate || items.length === 0) {
        return json(res, 400, { error: 'Customer, dates and at least one item are required' });
      }
      if (new Date(returnDate).getTime() <= new Date(orderDate).getTime()) {
        return json(res, 400, { error: 'Return date must be after the order date' });
      }
      const customer = customers.find((c) => c.id === customerId);
      if (!customer) return json(res, 400, { error: 'Customer not found' });

      const durationDays = rentalDaysBetween(orderDate, returnDate);
      const seen = new Set();
      const orderItems = [];
      let baseRentalTotal = 0;
      for (const line of items) {
        if (seen.has(line.inventoryId)) return json(res, 400, { error: 'Same item added twice' });
        seen.add(line.inventoryId);
        const inv = inventory.find((i) => i.id === line.inventoryId);
        if (!inv) return json(res, 400, { error: 'An inventory item could not be found' });
        const qty = Math.floor(Number(line.rentedQty));
        if (!Number.isInteger(qty) || qty < 1) return json(res, 400, { error: `Enter a valid quantity for ${inv.code}` });
        if (qty > inv.availableQty) return json(res, 409, { error: `Only ${inv.availableQty} pcs of ${inv.code} available` });
        baseRentalTotal += qty * inv.rentedPrice * durationDays;
        orderItems.push({
          inventoryId: inv.id, inventoryCode: inv.code, inventoryName: inv.name,
          rentedPrice: inv.rentedPrice, rentedQty: qty, returnedGoodQty: qty,
          missingQty: 0, missingChargeRate: inv.missingCharge, addedMissingCharge: 0,
        });
      }
      const orderNo = String(body.orderNo || '').trim().toUpperCase() || generateOrderNo(orders.map((o) => o.orderNo));
      if (orders.some((o) => o.orderNo === orderNo)) return json(res, 409, { error: `Order number ${orderNo} is already used` });
      const paid = Math.max(0, Math.min(Math.round(Number(advancePaid) || 0), baseRentalTotal));
      const stamp = now();
      const order = {
        id: `ord-${Date.now()}`, orderNo,
        customerId: customer.id, customerName: customer.name, customerPhone: customer.phone,
        customerAddress: String(customerAddress || '').trim() || customer.address,
        orderDate, returnDate, durationDays, status: 'BOOKED', items: orderItems,
        baseRentalTotal, missingDamageTotal: 0, grandTotal: baseRentalTotal,
        advancePaid: paid, balanceDue: baseRentalTotal - paid, createdAt: stamp, updatedAt: stamp,
      };
      orders.unshift(order);
      for (const item of orderItems) {
        const inv = inventory.find((i) => i.id === item.inventoryId);
        inv.availableQty = Math.max(0, inv.availableQty - item.rentedQty);
        inv.updatedAt = stamp;
      }
      return json(res, 200, order);
    }
    const ordMatch = path.match(/^\/api\/orders\/([\w-]+)(\/status|\/return|\/settle)?$/);
    if (ordMatch) {
      const id = ordMatch[1];
      const order = orders.find((o) => o.id === id);
      if (!order) return json(res, 404, { error: 'Not found' });

      if (req.method === 'GET') return json(res, 200, order);

      if (ordMatch[2] === '/status') {
        const transitions = { BOOKED: 'OUT_FOR_DELIVERY', OUT_FOR_DELIVERY: 'RETURN_INSPECTION', OVERDUE: 'RETURN_INSPECTION' };
        const target = transitions[order.status];
        if (!target || body.status !== target) {
          return json(res, 409, { error: target ? `This order can only move to ${target} next` : 'This order cannot move forward' });
        }
        order.status = target;
        order.updatedAt = now();
        return json(res, 200, { id: order.id, status: order.status, updatedAt: order.updatedAt });
      }

      if (ordMatch[2] === '/return') {
        if (order.status === 'RETURNED_UNPAID' || order.status === 'SETTLED') return json(res, 200, order);
        if (!LIVE.includes(order.status)) return json(res, 409, { error: 'This order has already been inspected and confirmed' });
        const details = Array.isArray(body.returnDetails) ? body.returnDetails : [];
        const stamp = now();
        let missingDamageTotal = 0;
        for (const item of order.items) {
          const detail = details.find((d) => d.inventoryId === item.inventoryId);
          const returnedGood = Math.min(Math.max(detail?.returnedGoodQty ?? item.rentedQty, 0), item.rentedQty);
          const missingQty = item.rentedQty - returnedGood;
          item.returnedGoodQty = returnedGood;
          item.missingQty = missingQty;
          item.addedMissingCharge = missingQty * item.missingChargeRate;
          missingDamageTotal += item.addedMissingCharge;
          const inv = inventory.find((i) => i.id === item.inventoryId);
          inv.availableQty = Math.min(inv.totalQty, inv.availableQty + returnedGood);
          inv.updatedAt = stamp;
          if (missingQty > 0) {
            lossLog = lossLog.filter((l) => !(l.orderId === order.id && l.itemCode === item.inventoryCode));
            lossLog.unshift({
              id: `loss-${order.id}-${item.inventoryId}`, orderId: order.id, orderNo: order.orderNo,
              customerId: order.customerId, customerName: order.customerName,
              itemCode: item.inventoryCode, itemName: item.inventoryName,
              missingQty, missingChargeRate: item.missingChargeRate,
              totalLossAmount: item.addedMissingCharge, recordedAt: stamp,
            });
          }
        }
        order.missingDamageTotal = missingDamageTotal;
        order.grandTotal = order.baseRentalTotal + missingDamageTotal;
        order.balanceDue = Math.max(0, order.grandTotal - order.advancePaid);
        order.status = 'RETURNED_UNPAID';
        order.updatedAt = stamp;
        return json(res, 200, order);
      }

      if (ordMatch[2] === '/settle') {
        if (order.status !== 'RETURNED_UNPAID') return json(res, 409, { error: 'Only returned (unpaid) orders can be settled' });
        const stamp = now();
        order.balanceDue = 0;
        order.status = 'SETTLED';
        order.settledAt = stamp;
        order.updatedAt = stamp;
        return json(res, 200, order);
      }
    }

    // ---- misc ----
    if (path === '/api/reset' && req.method === 'POST') {
      const seedOrders = buildSeedOrders();
      inventory = buildSeedInventory(seedOrders);
      customers = buildSeedCustomers();
      orders = seedOrders.map((o) => ({ ...o, items: o.items.map((i) => ({ ...i })) }));
      lossLog = buildSeedLossLog(seedOrders);
      return json(res, 200, { ok: true, orders: orders.length });
    }
    if (path === '/api/dashboard' && req.method === 'GET') {
      let itemsOut = 0;
      let itemsAvailable = 0;
      let lowStockCount = 0;
      for (const inv of inventory) {
        itemsOut += inv.totalQty - inv.availableQty;
        itemsAvailable += inv.availableQty;
        if (inv.availableQty < Math.max(20, inv.totalQty * 0.2)) lowStockCount += 1;
      }
      return json(res, 200, {
        totalRevenue: orders.reduce((s, o) => s + o.grandTotal, 0),
        activeOrdersOut: orders.filter((o) => ['BOOKED', 'OUT_FOR_DELIVERY'].includes(effectiveStatus(o))).length,
        pendingBalanceDues: orders.filter((o) => effectiveStatus(o) !== 'SETTLED').reduce((s, o) => s + o.balanceDue, 0),
        itemsOut, itemsAvailable, lowStockCount,
      });
    }
    if (path === '/api/loss-log' && req.method === 'GET') return json(res, 200, lossLog);

    return json(res, 404, { error: `No route: ${req.method} ${path}` });
  } catch (error) {
    return json(res, 500, { error: error instanceof Error ? error.message : 'Server error' });
  }
});

const PORT = Number(process.env.PORT) || 3001;
server.listen(PORT, () => {
  console.log(`Mock API running on http://localhost:${PORT}`);
});