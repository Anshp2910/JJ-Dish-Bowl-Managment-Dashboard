// ===========================
// Seed Data — Jay Jalaram Rentals
// Realistic Indian dish & bowl rental operations data.
//
// Everything (order totals, stock levels, loss log) is DERIVED from the
// order specs below, so the sample data can never drift out of sync:
//   baseTotal = Σ qty × ₹/day × days
//   grandTotal = baseTotal + Σ missingQty × ₹/pc
//   available = totalQty − (out on live orders) − (permanently lost pcs)
// ===========================

import type {
  InventoryItem,
  Customer,
  RentalOrder,
  OrderItem,
  LossLogEntry,
  OrderStatus,
} from './types';
import { isoDaysFromToday } from './lib/utils';

// ===========================
// Inventory — godown master (totals)
// ===========================

type InventorySeed = Omit<InventoryItem, 'availableQty' | 'createdAt' | 'updatedAt'>;

const inventorySeed: InventorySeed[] = [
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

const customerSeed: Array<Omit<Customer, 'createdAt' | 'updatedAt'>> = [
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

// ===========================
// Order specs (chronological) — Order Nos assigned in order
// ===========================

interface SeedItemSpec {
  inventoryId: string;
  qty: number;
  /** missing/broken pcs at return inspection (post-return statuses only) */
  missing?: number;
}

interface SeedOrderSpec {
  customerId: string;
  /** days from today the order was placed (negative = future booking) */
  placedDaysAgo: number;
  /** rental duration in days */
  days: number;
  status: OrderStatus;
  /** fraction of base total paid as booking advance */
  advanceRatio?: number;
  items: SeedItemSpec[];
}

const orderSeed: SeedOrderSpec[] = [
  // ---- ~5 months ago ----
  { customerId: 'cust-3', placedDaysAgo: 156, days: 3, status: 'SETTLED', items: [
    { inventoryId: 'inv-6', qty: 40 }, { inventoryId: 'inv-8', qty: 60 }, { inventoryId: 'inv-11', qty: 50 },
  ]},
  { customerId: 'cust-5', placedDaysAgo: 150, days: 2, status: 'SETTLED', items: [
    { inventoryId: 'inv-5', qty: 12 }, { inventoryId: 'inv-7', qty: 80 },
  ]},
  { customerId: 'cust-4', placedDaysAgo: 141, days: 4, status: 'SETTLED', items: [
    { inventoryId: 'inv-4', qty: 8 }, { inventoryId: 'inv-3', qty: 15, missing: 1 }, { inventoryId: 'inv-10', qty: 30 },
  ]},
  // ---- ~4 months ago ----
  { customerId: 'cust-1', placedDaysAgo: 128, days: 6, status: 'SETTLED', advanceRatio: 0.5, items: [
    { inventoryId: 'inv-1', qty: 90 }, { inventoryId: 'inv-2', qty: 120 }, { inventoryId: 'inv-7', qty: 90 }, { inventoryId: 'inv-9', qty: 40, missing: 1 },
  ]},
  { customerId: 'cust-2', placedDaysAgo: 120, days: 5, status: 'SETTLED', items: [
    { inventoryId: 'inv-1', qty: 70 }, { inventoryId: 'inv-6', qty: 35 }, { inventoryId: 'inv-12', qty: 4 },
  ]},
  { customerId: 'cust-6', placedDaysAgo: 112, days: 3, status: 'SETTLED', items: [
    { inventoryId: 'inv-4', qty: 12 }, { inventoryId: 'inv-8', qty: 55 }, { inventoryId: 'inv-11', qty: 40 },
  ]},
  { customerId: 'cust-10', placedDaysAgo: 104, days: 2, status: 'SETTLED', items: [
    { inventoryId: 'inv-9', qty: 50 }, { inventoryId: 'inv-11', qty: 30 }, { inventoryId: 'inv-2', qty: 40 },
  ]},
  // ---- ~3 months ago ----
  { customerId: 'cust-7', placedDaysAgo: 96, days: 4, status: 'SETTLED', advanceRatio: 0.5, items: [
    { inventoryId: 'inv-2', qty: 100 }, { inventoryId: 'inv-7', qty: 100 }, { inventoryId: 'inv-3', qty: 18 },
  ]},
  { customerId: 'cust-8', placedDaysAgo: 88, days: 3, status: 'SETTLED', items: [
    { inventoryId: 'inv-6', qty: 45 }, { inventoryId: 'inv-8', qty: 40 }, { inventoryId: 'inv-12', qty: 3, missing: 1 },
  ]},
  { customerId: 'cust-3', placedDaysAgo: 79, days: 2, status: 'SETTLED', items: [
    { inventoryId: 'inv-4', qty: 10 }, { inventoryId: 'inv-9', qty: 35 }, { inventoryId: 'inv-11', qty: 45 },
  ]},
  { customerId: 'cust-9', placedDaysAgo: 70, days: 5, status: 'SETTLED', advanceRatio: 0.7, items: [
    { inventoryId: 'inv-1', qty: 110 }, { inventoryId: 'inv-7', qty: 110 }, { inventoryId: 'inv-10', qty: 60, missing: 2 },
  ]},
  // ---- ~2 months ago ----
  { customerId: 'cust-2', placedDaysAgo: 61, days: 6, status: 'SETTLED', advanceRatio: 0.5, items: [
    { inventoryId: 'inv-1', qty: 130 }, { inventoryId: 'inv-2', qty: 150 }, { inventoryId: 'inv-7', qty: 130, missing: 3 },
  ]},
  { customerId: 'cust-5', placedDaysAgo: 53, days: 3, status: 'SETTLED', items: [
    { inventoryId: 'inv-5', qty: 16 }, { inventoryId: 'inv-6', qty: 40 }, { inventoryId: 'inv-8', qty: 70 },
  ]},
  { customerId: 'cust-4', placedDaysAgo: 47, days: 2, status: 'SETTLED', items: [
    { inventoryId: 'inv-3', qty: 20 }, { inventoryId: 'inv-10', qty: 40 }, { inventoryId: 'inv-11', qty: 35 },
  ]},
  { customerId: 'cust-1', placedDaysAgo: 40, days: 4, status: 'SETTLED', advanceRatio: 0.6, items: [
    { inventoryId: 'inv-2', qty: 130 }, { inventoryId: 'inv-7', qty: 120 }, { inventoryId: 'inv-6', qty: 50 },
  ]},
  { customerId: 'cust-6', placedDaysAgo: 33, days: 3, status: 'SETTLED', items: [
    { inventoryId: 'inv-1', qty: 60 }, { inventoryId: 'inv-9', qty: 45 }, { inventoryId: 'inv-11', qty: 40, missing: 2 },
  ]},
  // ---- ~1 month ago ----
  { customerId: 'cust-7', placedDaysAgo: 27, days: 3, status: 'SETTLED', items: [
    { inventoryId: 'inv-4', qty: 12 }, { inventoryId: 'inv-8', qty: 60 }, { inventoryId: 'inv-10', qty: 50 },
  ]},
  { customerId: 'cust-10', placedDaysAgo: 22, days: 2, status: 'SETTLED', items: [
    { inventoryId: 'inv-6', qty: 30 }, { inventoryId: 'inv-2', qty: 45 }, { inventoryId: 'inv-11', qty: 30 },
  ]},
  { customerId: 'cust-9', placedDaysAgo: 16, days: 4, status: 'SETTLED', advanceRatio: 0.75, items: [
    { inventoryId: 'inv-1', qty: 100 }, { inventoryId: 'inv-7', qty: 100 }, { inventoryId: 'inv-9', qty: 40 },
  ]},
  { customerId: 'cust-8', placedDaysAgo: 12, days: 3, status: 'SETTLED', items: [
    { inventoryId: 'inv-5', qty: 10 }, { inventoryId: 'inv-3', qty: 22 }, { inventoryId: 'inv-8', qty: 45, missing: 1 },
  ]},
  { customerId: 'cust-3', placedDaysAgo: 9, days: 2, status: 'SETTLED', items: [
    { inventoryId: 'inv-4', qty: 8 }, { inventoryId: 'inv-10', qty: 40 }, { inventoryId: 'inv-11', qty: 50 },
  ]},
  // ---- current cycle (last ~2 weeks + upcoming bookings) ----
  { customerId: 'cust-1', placedDaysAgo: 12, days: 10, status: 'SETTLED', advanceRatio: 0.55, items: [
    { inventoryId: 'inv-1', qty: 120 }, { inventoryId: 'inv-7', qty: 120 }, { inventoryId: 'inv-2', qty: 80, missing: 2 },
  ]},
  { customerId: 'cust-2', placedDaysAgo: 9, days: 8, status: 'SETTLED', advanceRatio: 0.25, items: [
    { inventoryId: 'inv-4', qty: 20 }, { inventoryId: 'inv-3', qty: 30, missing: 1 }, { inventoryId: 'inv-8', qty: 40 },
  ]},
  { customerId: 'cust-3', placedDaysAgo: 5, days: 5, status: 'OUT_FOR_DELIVERY', advanceRatio: 0.25, items: [
    { inventoryId: 'inv-1', qty: 200 }, { inventoryId: 'inv-9', qty: 150 }, { inventoryId: 'inv-10', qty: 180 }, { inventoryId: 'inv-11', qty: 220 },
  ]},
  { customerId: 'cust-4', placedDaysAgo: 3, days: 4, status: 'BOOKED', advanceRatio: 0.5, items: [
    { inventoryId: 'inv-6', qty: 60 }, { inventoryId: 'inv-12', qty: 8 },
  ]},
  { customerId: 'cust-5', placedDaysAgo: 2, days: 3, status: 'OUT_FOR_DELIVERY', advanceRatio: 0.5, items: [
    { inventoryId: 'inv-5', qty: 24 }, { inventoryId: 'inv-2', qty: 100 }, { inventoryId: 'inv-7', qty: 100 },
  ]},
  { customerId: 'cust-6', placedDaysAgo: 7, days: 2, status: 'RETURN_INSPECTION', advanceRatio: 0.57, items: [
    { inventoryId: 'inv-1', qty: 80, missing: 2 }, { inventoryId: 'inv-10', qty: 60 },
  ]},
  { customerId: 'cust-7', placedDaysAgo: -1, days: 4, status: 'BOOKED', advanceRatio: 0.5, items: [
    { inventoryId: 'inv-4', qty: 10 }, { inventoryId: 'inv-3', qty: 20 }, { inventoryId: 'inv-9', qty: 30 }, { inventoryId: 'inv-11', qty: 30 },
  ]},
];

const POST_RETURN_STATUSES: OrderStatus[] = ['RETURNED_UNPAID', 'SETTLED'];

// ===========================
// Builders
// ===========================

export const seedCustomers: Customer[] = buildSeedCustomers();
export function buildSeedCustomers(): Customer[] {
  const created = isoDaysFromToday(-200);
  return customerSeed.map((c) => ({ ...c, createdAt: created, updatedAt: created }));
}

export function buildSeedOrders(): RentalOrder[] {
  const priceOf = new Map(inventorySeed.map((i) => [i.id, i]));
  const customerOf = new Map(customerSeed.map((c) => [c.id, c]));

  return orderSeed.map((spec, index) => {
    const customer = customerOf.get(spec.customerId)!;
    const orderDate = isoDaysFromToday(-spec.placedDaysAgo);
    const returnDate = isoDaysFromToday(spec.days - spec.placedDaysAgo);
    const postReturn = POST_RETURN_STATUSES.includes(spec.status);

    let baseRentalTotal = 0;
    let missingDamageTotal = 0;

    const items: OrderItem[] = spec.items.map((specItem) => {
      const inv = priceOf.get(specItem.inventoryId)!;
      const rowTotal = specItem.qty * inv.rentedPrice * spec.days;
      baseRentalTotal += rowTotal;
      const missingQty = postReturn ? (specItem.missing ?? 0) : 0;
      missingDamageTotal += missingQty * inv.missingCharge;
      return {
        inventoryId: inv.id,
        inventoryCode: inv.code,
        inventoryName: inv.name,
        rentedPrice: inv.rentedPrice,
        rentedQty: specItem.qty,
        returnedGoodQty: postReturn ? specItem.qty - missingQty : 0,
        missingQty,
        missingChargeRate: inv.missingCharge,
        addedMissingCharge: missingQty * inv.missingCharge,
      };
    });

    const grandTotal = baseRentalTotal + missingDamageTotal;
    // Settled orders are paid in full; live orders carry the booking advance.
    const advancePaid = spec.status === 'SETTLED'
      ? grandTotal
      : Math.round(baseRentalTotal * (spec.advanceRatio ?? 0));
    const balanceDue = Math.max(0, grandTotal - advancePaid);

    return {
      id: `ord-${index + 1}`,
      orderNo: `ORD-${1001 + index}`,
      customerId: customer.id,
      customerName: customer.name,
      customerPhone: customer.phone,
      customerAddress: customer.address,
      orderDate,
      returnDate,
      durationDays: spec.days,
      status: spec.status,
      items,
      baseRentalTotal,
      missingDamageTotal,
      grandTotal,
      advancePaid,
      balanceDue,
      settledAt: spec.status === 'SETTLED' ? returnDate : undefined,
      createdAt: orderDate,
      updatedAt: postReturn ? returnDate : orderDate,
    };
  });
}
export const seedOrders: RentalOrder[] = buildSeedOrders();
export const seedLossLog = buildSeedLossLog(seedOrders);

export function buildSeedLossLog(orders: RentalOrder[]): LossLogEntry[] {
  const entries: LossLogEntry[] = [];
  for (const order of orders) {
    if (!POST_RETURN_STATUSES.includes(order.status)) continue;
    for (const item of order.items) {
      if (item.missingQty <= 0) continue;
      entries.push({
        id: `loss-${order.id}-${item.inventoryId}`,
        orderId: order.id,
        orderNo: order.orderNo,
        customerId: order.customerId,
        customerName: order.customerName,
        itemCode: item.inventoryCode,
        itemName: item.inventoryName,
        missingQty: item.missingQty,
        missingChargeRate: item.missingChargeRate,
        totalLossAmount: item.addedMissingCharge,
        recordedAt: order.updatedAt,
      });
    }
  }
  return entries;
}

/**
 * availableQty = totalQty − pieces still out on live orders − permanently lost pieces.
 * Computed (never hand-maintained) so stock can never go negative or inconsistent.
 */
export const seedInventory: InventoryItem[] = buildSeedInventory(seedOrders);
export function buildSeedInventory(orders: RentalOrder[]): InventoryItem[] {
  const LIVE_STATUSES: OrderStatus[] = ['BOOKED', 'OUT_FOR_DELIVERY', 'RETURN_INSPECTION', 'OVERDUE'];
  const created = isoDaysFromToday(-210);
  return inventorySeed.map((seed) => {
    let outOnRent = 0;
    let permanentlyLost = 0;
    for (const order of orders) {
      for (const item of order.items) {
        if (item.inventoryId !== seed.id) continue;
        if (LIVE_STATUSES.includes(order.status)) outOnRent += item.rentedQty;
        if (POST_RETURN_STATUSES.includes(order.status)) permanentlyLost += item.missingQty;
      }
    }
    return {
      ...seed,
      availableQty: Math.max(0, seed.totalQty - outOnRent - permanentlyLost),
      createdAt: created,
      updatedAt: created,
    };
  });
}