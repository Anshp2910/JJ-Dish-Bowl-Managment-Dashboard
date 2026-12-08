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

async function one<T>(text: string, params?: unknown[]): Promise<T | null> {
  const rows = await query<T>(text, params);
  return rows[0] ?? null;
}

function isoDaysFromToday(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

function buildSeedCustomers() {
  const customerSeed = [
    { id: 'cust-1', name: 'Sharma Family Wedding', phone: '9876543210', address: '42, Civil Lines, Meerut, Uttar Pradesh 250001' },
    { id: 'cust-2', name: 'Gupta Wedding Event', phone: '9876543211', address: '18, Rajendra Nagar, Lucknow, Uttar Pradesh 226001' },
    { id: 'cust-3', name: 'Mehta Temple Committee', phone: '9876543212', address: 'Temple Road, Near Hanuman Mandir, Agra, Uttar Pradesh 282001' },
    { id: 'cust-4', name: 'Kapoor Puja Samagri', phone: '9876543213', address: '21-B, Patel Nagar, Kanpur, Uttar Pradesh 208001' },
    { id: 'cust-5', name: 'Verma Banquet Hall', phone: '9876543214', address: 'Hall No. 7, Gaurav Complex, Greater Noida, Uttar Pradesh 201306' },
    { id: 'cust-6', name: 'Singh Rishangiri Ashram', phone: '9876543215', address: 'Ashram Road, Rishangiri, Bareilly, Uttar Pradesh 243001' },
    { id: 'cust-7', name: 'Jain Durgapur Function', phone: '9876543216', address: 'Sector 12, Durgapur, West Bengal 700001' },
    { id: 'cust-8', name: 'Yadav Grah Pravesh', phone: '9876543217', address: '56, Kidwai Nagar, Kanpur, Uttar Pradesh 208011' },
    { id: 'cust-9', name: 'Agarwal Sitaram Group', phone: '9876543218', address: 'Sitaram Bhawan, GT Road, Ghaziabad, Uttar Pradesh 201001' },
    { id: 'cust-10', name: 'Trivedi Ann Prasad', phone: '9876543219', address: '9, Sanskriti Path, Memnagar, Ahmedabad, Gujarat 380052' },
    { id: 'cust-11', name: 'Mishra Kanya Sanskar', phone: '9876543220', address: '3, Sattu Lane, Varanasi, Uttar Pradesh 221001' },
    { id: 'cust-12', name: 'Chauhan Dharmashala', phone: '9876543221', address: 'Dharmashala Road, Haridwar, Uttarakhand 249401' },
  ];
  const created = isoDaysFromToday(-200);
  return customerSeed.map((c) => ({ ...c, createdAt: created, updatedAt: created }));
}

interface SeedItemSpec { inventoryId: string; qty: number; missing?: number; }
interface SeedOrderSpec {
  customerId: string; placedDaysAgo: number; days: number; status: string; advanceRatio?: number; items: SeedItemSpec[];
}

const inventorySeed = [
  { id: 'inv-1', code: 'DSH-01', name: 'Full Steel Thali Set (4-piece)', totalQty: 400, rentedPrice: 45, missingCharge: 350 },
  { id: 'inv-2', code: 'DSH-02', name: 'Small Steel Katori Bowl', totalQty: 500, rentedPrice: 12, missingCharge: 80 },
  { id: 'inv-3', code: 'DSH-03', name: 'Medium Steel Serving Bowl', totalQty: 120, rentedPrice: 35, missingCharge: 220 },
  { id: 'inv-4', code: 'DSH-04', name: 'Large Stainless Steel Patila (Curd/Prasad)', totalQty: 80, rentedPrice: 55, missingCharge: 450 },
  { id: 'inv-5', code: 'DSH-05', name: 'Steel Karaahi (Wok) with Lid', totalQty: 60, rentedPrice: 70, missingCharge: 550 },
  { id: 'inv-6', code: 'DSH-06', name: 'Steel Chaat Thali with Lid', totalQty: 150, rentedPrice: 40, missingCharge: 300 },
  { id: 'inv-7', code: 'BWL-01', name: 'Melamine Plate (Dinner, 10-inch)', totalQty: 400, rentedPrice: 8, missingCharge: 60 },
  { id: 'inv-8', code: 'BWL-02', name: 'Melamine Bowl (Soup/Kadhi, 500ml)', totalQty: 350, rentedPrice: 6, missingCharge: 45 },
  { id: 'inv-9', code: 'BWL-03', name: 'Halwa Bowl (Heavy Steel, 200ml)', totalQty: 210, rentedPrice: 15, missingCharge: 120 },
  { id: 'inv-10', code: 'BWL-04', name: 'Laddoo/Tilak Bowl (Steel, 100ml)', totalQty: 250, rentedPrice: 10, missingCharge: 90 },
  { id: 'inv-11', code: 'DSH-07', name: 'Steel Glass (120ml, Prashad)', totalQty: 300, rentedPrice: 5, missingCharge: 40 },
  { id: 'inv-12', code: 'DSH-08', name: 'Brass Jhari (Flame Lamp)', totalQty: 40, rentedPrice: 95, missingCharge: 1200 },
];

const orderSeed: SeedOrderSpec[] = [
  { customerId: 'cust-3', placedDaysAgo: 156, days: 3, status: 'SETTLED', items: [{ inventoryId: 'inv-6', qty: 40 }, { inventoryId: 'inv-8', qty: 60 }, { inventoryId: 'inv-11', qty: 50 }] },
  { customerId: 'cust-5', placedDaysAgo: 150, days: 2, status: 'SETTLED', items: [{ inventoryId: 'inv-5', qty: 12 }, { inventoryId: 'inv-7', qty: 80 }] },
  { customerId: 'cust-4', placedDaysAgo: 141, days: 4, status: 'SETTLED', items: [{ inventoryId: 'inv-4', qty: 8 }, { inventoryId: 'inv-3', qty: 15, missing: 1 }, { inventoryId: 'inv-10', qty: 30 }] },
  { customerId: 'cust-1', placedDaysAgo: 128, days: 6, status: 'SETTLED', advanceRatio: 0.5, items: [{ inventoryId: 'inv-1', qty: 90 }, { inventoryId: 'inv-2', qty: 120 }, { inventoryId: 'inv-7', qty: 90 }, { inventoryId: 'inv-9', qty: 40, missing: 1 }] },
  { customerId: 'cust-2', placedDaysAgo: 120, days: 5, status: 'SETTLED', items: [{ inventoryId: 'inv-1', qty: 70 }, { inventoryId: 'inv-6', qty: 35 }, { inventoryId: 'inv-12', qty: 4 }] },
  { customerId: 'cust-6', placedDaysAgo: 112, days: 3, status: 'SETTLED', items: [{ inventoryId: 'inv-4', qty: 12 }, { inventoryId: 'inv-8', qty: 55 }, { inventoryId: 'inv-11', qty: 40 }] },
  { customerId: 'cust-10', placedDaysAgo: 104, days: 2, status: 'SETTLED', items: [{ inventoryId: 'inv-9', qty: 50 }, { inventoryId: 'inv-11', qty: 30 }, { inventoryId: 'inv-2', qty: 40 }] },
  { customerId: 'cust-7', placedDaysAgo: 96, days: 4, status: 'SETTLED', advanceRatio: 0.5, items: [{ inventoryId: 'inv-2', qty: 100 }, { inventoryId: 'inv-7', qty: 100 }, { inventoryId: 'inv-3', qty: 18 }] },
  { customerId: 'cust-8', placedDaysAgo: 88, days: 3, status: 'SETTLED', items: [{ inventoryId: 'inv-6', qty: 45 }, { inventoryId: 'inv-8', qty: 40 }, { inventoryId: 'inv-12', qty: 3, missing: 1 }] },
  { customerId: 'cust-3', placedDaysAgo: 79, days: 2, status: 'SETTLED', items: [{ inventoryId: 'inv-4', qty: 10 }, { inventoryId: 'inv-9', qty: 35 }, { inventoryId: 'inv-11', qty: 45 }] },
  { customerId: 'cust-9', placedDaysAgo: 70, days: 5, status: 'SETTLED', advanceRatio: 0.7, items: [{ inventoryId: 'inv-1', qty: 110 }, { inventoryId: 'inv-7', qty: 110 }, { inventoryId: 'inv-10', qty: 60, missing: 2 }] },
  { customerId: 'cust-2', placedDaysAgo: 61, days: 6, status: 'SETTLED', advanceRatio: 0.5, items: [{ inventoryId: 'inv-1', qty: 130 }, { inventoryId: 'inv-2', qty: 150 }, { inventoryId: 'inv-7', qty: 130, missing: 3 }] },
  { customerId: 'cust-5', placedDaysAgo: 53, days: 3, status: 'SETTLED', items: [{ inventoryId: 'inv-5', qty: 16 }, { inventoryId: 'inv-6', qty: 40 }, { inventoryId: 'inv-8', qty: 70 }] },
  { customerId: 'cust-4', placedDaysAgo: 47, days: 2, status: 'SETTLED', items: [{ inventoryId: 'inv-3', qty: 20 }, { inventoryId: 'inv-10', qty: 40 }, { inventoryId: 'inv-11', qty: 35 }] },
  { customerId: 'cust-1', placedDaysAgo: 40, days: 4, status: 'SETTLED', advanceRatio: 0.6, items: [{ inventoryId: 'inv-2', qty: 130 }, { inventoryId: 'inv-7', qty: 120 }, { inventoryId: 'inv-6', qty: 50 }] },
  { customerId: 'cust-6', placedDaysAgo: 33, days: 3, status: 'SETTLED', items: [{ inventoryId: 'inv-1', qty: 60 }, { inventoryId: 'inv-9', qty: 45 }, { inventoryId: 'inv-11', qty: 40, missing: 2 }] },
  { customerId: 'cust-7', placedDaysAgo: 27, days: 3, status: 'SETTLED', items: [{ inventoryId: 'inv-4', qty: 12 }, { inventoryId: 'inv-8', qty: 60 }, { inventoryId: 'inv-10', qty: 50 }] },
  { customerId: 'cust-10', placedDaysAgo: 22, days: 2, status: 'SETTLED', items: [{ inventoryId: 'inv-6', qty: 30 }, { inventoryId: 'inv-2', qty: 45 }, { inventoryId: 'inv-11', qty: 30 }] },
  { customerId: 'cust-9', placedDaysAgo: 16, days: 4, status: 'SETTLED', advanceRatio: 0.75, items: [{ inventoryId: 'inv-1', qty: 100 }, { inventoryId: 'inv-7', qty: 110 }, { inventoryId: 'inv-9', qty: 40 }] },
  { customerId: 'cust-8', placedDaysAgo: 12, days: 3, status: 'SETTLED', items: [{ inventoryId: 'inv-5', qty: 10 }, { inventoryId: 'inv-3', qty: 22 }, { inventoryId: 'inv-8', qty: 45, missing: 1 }] },
  { customerId: 'cust-3', placedDaysAgo: 9, days: 2, status: 'SETTLED', items: [{ inventoryId: 'inv-4', qty: 8 }, { inventoryId: 'inv-10', qty: 40 }, { inventoryId: 'inv-11', qty: 50 }] },
  { customerId: 'cust-1', placedDaysAgo: 12, days: 10, status: 'SETTLED', advanceRatio: 0.55, items: [{ inventoryId: 'inv-1', qty: 120 }, { inventoryId: 'inv-7', qty: 120 }, { inventoryId: 'inv-2', qty: 80, missing: 2 }] },
  { customerId: 'cust-2', placedDaysAgo: 9, days: 8, status: 'SETTLED', advanceRatio: 0.25, items: [{ inventoryId: 'inv-4', qty: 20 }, { inventoryId: 'inv-3', qty: 30, missing: 1 }, { inventoryId: 'inv-8', qty: 40 }] },
  { customerId: 'cust-3', placedDaysAgo: 5, days: 5, status: 'OUT_FOR_DELIVERY', advanceRatio: 0.25, items: [{ inventoryId: 'inv-1', qty: 200 }, { inventoryId: 'inv-9', qty: 150 }, { inventoryId: 'inv-10', qty: 180 }, { inventoryId: 'inv-11', qty: 220 }] },
  { customerId: 'cust-4', placedDaysAgo: 3, days: 4, status: 'BOOKED', advanceRatio: 0.5, items: [{ inventoryId: 'inv-6', qty: 60 }, { inventoryId: 'inv-12', qty: 8 }] },
  { customerId: 'cust-5', placedDaysAgo: 2, days: 3, status: 'OUT_FOR_DELIVERY', advanceRatio: 0.5, items: [{ inventoryId: 'inv-5', qty: 24 }, { inventoryId: 'inv-2', qty: 100 }, { inventoryId: 'inv-7', qty: 100 }] },
  { customerId: 'cust-6', placedDaysAgo: 7, days: 2, status: 'RETURN_INSPECTION', advanceRatio: 0.57, items: [{ inventoryId: 'inv-1', qty: 80, missing: 2 }, { inventoryId: 'inv-10', qty: 60 }] },
  { customerId: 'cust-7', placedDaysAgo: -1, days: 4, status: 'BOOKED', advanceRatio: 0.5, items: [{ inventoryId: 'inv-4', qty: 10 }, { inventoryId: 'inv-3', qty: 20 }, { inventoryId: 'inv-9', qty: 30 }, { inventoryId: 'inv-11', qty: 30 }] },
];

const POST_RETURN_STATUSES = ['RETURNED_UNPAID', 'SETTLED'];

function buildSeedOrders() {
  const priceOf = new Map(inventorySeed.map((i) => [i.id, i]));
  const customerOf = new Map(buildSeedCustomers().map((c) => [c.id, c]));

  return orderSeed.map((spec, index) => {
    const customer = customerOf.get(spec.customerId)!;
    const orderDate = isoDaysFromToday(-spec.placedDaysAgo);
    const returnDate = isoDaysFromToday(spec.days - spec.placedDaysAgo);
    const postReturn = POST_RETURN_STATUSES.includes(spec.status);

    let baseRentalTotal = 0;
    let missingDamageTotal = 0;

    const items = spec.items.map((specItem) => {
      const inv = priceOf.get(specItem.inventoryId)!;
      const rowTotal = specItem.qty * inv.rentedPrice * spec.days;
      baseRentalTotal += rowTotal;
      const missingQty = postReturn ? (specItem.missing ?? 0) : 0;
      missingDamageTotal += missingQty * inv.missingCharge;
      return {
        inventoryId: inv.id, inventoryCode: inv.code, inventoryName: inv.name,
        rentedPrice: inv.rentedPrice, rentedQty: specItem.qty,
        returnedGoodQty: postReturn ? specItem.qty - missingQty : 0,
        missingQty, missingChargeRate: inv.missingCharge, addedMissingCharge: missingQty * inv.missingCharge,
      };
    });

    const grandTotal = baseRentalTotal + missingDamageTotal;
    const advancePaid = spec.status === 'SETTLED'
      ? grandTotal
      : Math.round(baseRentalTotal * (spec.advanceRatio ?? 0));
    const balanceDue = Math.max(0, grandTotal - advancePaid);

    return {
      id: `ord-${index + 1}`, orderNo: `ORD-${1001 + index}`,
      customerId: customer.id, customerName: customer.name, customerPhone: customer.phone, customerAddress: customer.address,
      orderDate, returnDate, durationDays: spec.days, status: spec.status, items,
      baseRentalTotal, missingDamageTotal, grandTotal, advancePaid, balanceDue,
      settledAt: spec.status === 'SETTLED' ? returnDate : undefined,
      createdAt: orderDate, updatedAt: postReturn ? returnDate : orderDate,
    };
  });
}

function buildSeedLossLog(orders: any[]) {
  const entries: any[] = [];
  for (const order of orders) {
    if (!POST_RETURN_STATUSES.includes(order.status)) continue;
    for (const item of order.items) {
      if (item.missingQty <= 0) continue;
      entries.push({
        id: `loss-${order.id}-${item.inventoryId}`, orderId: order.id, orderNo: order.orderNo,
        customerId: order.customerId, customerName: order.customerName,
        itemCode: item.inventoryCode, itemName: item.inventoryName,
        missingQty: item.missingQty, missingChargeRate: item.missingChargeRate,
        totalLossAmount: item.addedMissingCharge, recordedAt: order.updatedAt,
      });
    }
  }
  return entries;
}

function buildSeedInventory(orders: any[]) {
  const LIVE_STATUSES = ['BOOKED', 'OUT_FOR_DELIVERY', 'RETURN_INSPECTION', 'OVERDUE'];
  const created = isoDaysFromToday(-210);
  return inventorySeed.map((seed) => {
    let outOnRent = 0; let permanentlyLost = 0;
    for (const order of orders) {
      for (const item of order.items) {
        if (item.inventoryId !== seed.id) continue;
        if (LIVE_STATUSES.includes(order.status)) outOnRent += item.rentedQty;
        if (POST_RETURN_STATUSES.includes(order.status)) permanentlyLost += item.missingQty;
      }
    }
    return { ...seed, availableQty: Math.max(0, seed.totalQty - outOnRent - permanentlyLost), createdAt: created, updatedAt: created };
  });
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const [{ count: customerCount }] = await query<{ count: string }>('SELECT COUNT(*)::text AS count FROM public.customers');
    if (Number(customerCount) > 0) {
      return res.json({ seeded: false, message: 'Database already has data — seed skipped' });
    }

    const customers = buildSeedCustomers();
    const orders = buildSeedOrders();
    const inventory = buildSeedInventory(orders);
    const lossLog = buildSeedLossLog(orders);

    for (const inv of inventory) {
      await query(
        `INSERT INTO public.inventory (id, code, name, total_qty, available_qty, rented_price, missing_charge, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $8)`,
        [inv.id, inv.code, inv.name, inv.totalQty, inv.availableQty, inv.rentedPrice, inv.missingCharge, inv.createdAt],
      );
    }
    for (const c of customers) {
      await query(
        'INSERT INTO public.customers (id, name, phone, address, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $5)',
        [c.id, c.name, c.phone, c.address, c.createdAt],
      );
    }
    for (const o of orders) {
      await query(
        `INSERT INTO public.orders (id, order_no, customer_id, customer_name, customer_phone, customer_address,
           order_date, return_date, duration_days, status, base_rental_total, missing_damage_total,
           grand_total, advance_paid, balance_due, settled_at, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $17)`,
        [o.id, o.orderNo, o.customerId, o.customerName, o.customerPhone, o.customerAddress,
         o.orderDate, o.returnDate, o.durationDays, o.status, o.baseRentalTotal, o.missingDamageTotal,
         o.grandTotal, o.advancePaid, o.balanceDue, o.settledAt ?? null, o.createdAt],
      );
      for (const item of o.items) {
        await query(
          `INSERT INTO public.order_items (order_id, inventory_id, inventory_code, inventory_name,
             rented_qty, returned_good_qty, missing_qty, missing_charge_rate, added_missing_charge, rented_price)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
          [o.id, item.inventoryId, item.inventoryCode, item.inventoryName,
           item.rentedQty, item.returnedGoodQty, item.missingQty, item.missingChargeRate,
           item.addedMissingCharge, item.rentedPrice],
        );
      }
    }
    for (const l of lossLog) {
      await query(
        `INSERT INTO public.loss_log (id, order_id, order_no, customer_id, customer_name,
           item_code, item_name, missing_qty, missing_charge_rate, total_loss_amount, recorded_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
        [l.id, l.orderId, l.orderNo, l.customerId, l.customerName, l.itemCode, l.itemName,
         l.missingQty, l.missingChargeRate, l.totalLossAmount, l.recordedAt],
      );
    }
    res.json({ seeded: true, message: 'Sample dataset loaded' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to seed database' });
  }
}