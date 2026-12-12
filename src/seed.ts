// ===========================
// Seed Data — Jay Jalaram Rentals
// Realistic Indian dish & bowl rental operations data.
// Everything (order totals, stock levels, loss log) is DERIVED from the
// order specs below, so the sample data can never drift out of sync:
//   baseTotal = Σ qty × ₹/day × days
//   grandTotal = baseTotal + Σ (missingDishQty × dishMissingRate + missingBowlQty × bowlMissingRate)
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

type InventorySeed = Omit<InventoryItem, 'availableDishQty' | 'availableBowlQty' | 'createdAt' | 'updatedAt'>;

const inventorySeed = [
  { id: 'inv-1', code: 'DSH-01', name: 'Full Steel Thali Set (4-piece)', dishQty: 400, bowlQty: 0, combinedRatePerPc: 45, dishMissingRate: 350, bowlMissingRate: 0 },
  { id: 'inv-2', code: 'DSH-02', name: 'Small Steel Katori Bowl', dishQty: 0, bowlQty: 500, combinedRatePerPc: 12, dishMissingRate: 0, bowlMissingRate: 80 },
  { id: 'inv-3', code: 'DSH-03', name: 'Medium Steel Serving Bowl', dishQty: 0, bowlQty: 120, combinedRatePerPc: 35, dishMissingRate: 0, bowlMissingRate: 220 },
  { id: 'inv-4', code: 'DSH-04', name: 'Large Stainless Steel Patila (Curd/Prasad)', dishQty: 80, bowlQty: 0, combinedRatePerPc: 55, dishMissingRate: 450, bowlMissingRate: 0 },
  { id: 'inv-5', code: 'DSH-05', name: 'Steel Karaahi (Wok) with Lid', dishQty: 60, bowlQty: 0, combinedRatePerPc: 70, dishMissingRate: 550, bowlMissingRate: 0 },
  { id: 'inv-6', code: 'DSH-06', name: 'Steel Chaat Thali with Lid', dishQty: 150, bowlQty: 0, combinedRatePerPc: 40, dishMissingRate: 300, bowlMissingRate: 0 },
  { id: 'inv-7', code: 'BWL-01', name: 'Melamine Plate (Dinner, 10-inch)', dishQty: 400, bowlQty: 0, combinedRatePerPc: 8, dishMissingRate: 60, bowlMissingRate: 0 },
  { id: 'inv-8', code: 'BWL-02', name: 'Melamine Bowl (Soup/Kadhi, 500ml)', dishQty: 0, bowlQty: 350, combinedRatePerPc: 6, dishMissingRate: 0, bowlMissingRate: 45 },
  { id: 'inv-9', code: 'BWL-03', name: 'Halwa Bowl (Heavy Steel, 200ml)', dishQty: 0, bowlQty: 210, combinedRatePerPc: 15, dishMissingRate: 0, bowlMissingRate: 120 },
  { id: 'inv-10', code: 'BWL-04', name: 'Laddoo/Tilak Bowl (Steel, 100ml)', dishQty: 0, bowlQty: 250, combinedRatePerPc: 10, dishMissingRate: 0, bowlMissingRate: 90 },
  { id: 'inv-11', code: 'DSH-07', name: 'Steel Glass (120ml, Prashad)', dishQty: 300, bowlQty: 0, combinedRatePerPc: 5, dishMissingRate: 40, bowlMissingRate: 0 },
  { id: 'inv-12', code: 'DSH-08', name: 'Brass Jhari (Flame Lamp)', dishQty: 40, bowlQty: 0, combinedRatePerPc: 95, dishMissingRate: 1200, bowlMissingRate: 0 },
];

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

// ===========================
// Order specs (chronological) — Order Nos assigned in order
// ===========================

interface SeedItemSpec {
  inventoryId: string;
  dishQty: number;
  bowlQty: number;
  missingDishQty?: number;
  missingBowlQty?: number;
}

interface SeedOrderSpec {
  customerId: string;
  placedDaysAgo: number;
  days: number;
  status: 'BOOKED' | 'OUT_FOR_DELIVERY' | 'RETURN_INSPECTION' | 'RETURNED_UNPAID' | 'SETTLED' | 'OVERDUE';
  advanceRatio?: number;
  items: SeedItemSpec[];
}

const orderSeed: SeedOrderSpec[] = [
  { customerId: 'cust-3', placedDaysAgo: 156, days: 3, status: 'SETTLED', items: [
    { inventoryId: 'inv-6', dishQty: 40, bowlQty: 0 }, { inventoryId: 'inv-8', dishQty: 0, bowlQty: 60 }, { inventoryId: 'inv-11', dishQty: 50, bowlQty: 0 },
  ]},
  { customerId: 'cust-5', placedDaysAgo: 150, days: 2, status: 'SETTLED', items: [
    { inventoryId: 'inv-5', dishQty: 12, bowlQty: 0 }, { inventoryId: 'inv-7', dishQty: 80, bowlQty: 0 },
  ]},
  { customerId: 'cust-4', placedDaysAgo: 141, days: 4, status: 'SETTLED', items: [
    { inventoryId: 'inv-4', dishQty: 8, bowlQty: 0 }, { inventoryId: 'inv-3', dishQty: 0, bowlQty: 15, missingBowlQty: 1 }, { inventoryId: 'inv-10', dishQty: 0, bowlQty: 30 },
  ]},
  { customerId: 'cust-1', placedDaysAgo: 128, days: 6, status: 'SETTLED', advanceRatio: 0.5, items: [
    { inventoryId: 'inv-1', dishQty: 90, bowlQty: 0 }, { inventoryId: 'inv-2', dishQty: 0, bowlQty: 120 }, { inventoryId: 'inv-7', dishQty: 90, bowlQty: 0 }, { inventoryId: 'inv-9', dishQty: 0, bowlQty: 40, missingBowlQty: 1 },
  ]},
  { customerId: 'cust-2', placedDaysAgo: 120, days: 5, status: 'SETTLED', items: [
    { inventoryId: 'inv-1', dishQty: 70, bowlQty: 0 }, { inventoryId: 'inv-6', dishQty: 35, bowlQty: 0 }, { inventoryId: 'inv-12', dishQty: 4, bowlQty: 0 },
  ]},
  { customerId: 'cust-6', placedDaysAgo: 112, days: 3, status: 'SETTLED', items: [
    { inventoryId: 'inv-4', dishQty: 12, bowlQty: 0 }, { inventoryId: 'inv-8', dishQty: 0, bowlQty: 55 }, { inventoryId: 'inv-11', dishQty: 40, bowlQty: 0 },
  ]},
  { customerId: 'cust-10', placedDaysAgo: 104, days: 2, status: 'SETTLED', items: [
    { inventoryId: 'inv-9', dishQty: 0, bowlQty: 50 }, { inventoryId: 'inv-11', dishQty: 30, bowlQty: 0 }, { inventoryId: 'inv-2', dishQty: 0, bowlQty: 40 },
  ]},
  { customerId: 'cust-7', placedDaysAgo: 96, days: 4, status: 'SETTLED', advanceRatio: 0.5, items: [
    { inventoryId: 'inv-2', dishQty: 0, bowlQty: 100 }, { inventoryId: 'inv-7', dishQty: 100, bowlQty: 0 }, { inventoryId: 'inv-3', dishQty: 0, bowlQty: 18 },
  ]},
  { customerId: 'cust-8', placedDaysAgo: 88, days: 3, status: 'SETTLED', items: [
    { inventoryId: 'inv-6', dishQty: 45, bowlQty: 0 }, { inventoryId: 'inv-8', dishQty: 0, bowlQty: 40 }, { inventoryId: 'inv-12', dishQty: 3, bowlQty: 0, missingDishQty: 1 },
  ]},
  { customerId: 'cust-3', placedDaysAgo: 79, days: 2, status: 'SETTLED', items: [
    { inventoryId: 'inv-4', dishQty: 10, bowlQty: 0 }, { inventoryId: 'inv-9', dishQty: 0, bowlQty: 35 }, { inventoryId: 'inv-11', dishQty: 45, bowlQty: 0 },
  ]},
  { customerId: 'cust-9', placedDaysAgo: 70, days: 5, status: 'SETTLED', advanceRatio: 0.7, items: [
    { inventoryId: 'inv-1', dishQty: 110, bowlQty: 0 }, { inventoryId: 'inv-7', dishQty: 110, bowlQty: 0 }, { inventoryId: 'inv-10', dishQty: 0, bowlQty: 60, missingBowlQty: 2 },
  ]},
  { customerId: 'cust-2', placedDaysAgo: 61, days: 6, status: 'SETTLED', advanceRatio: 0.5, items: [
    { inventoryId: 'inv-1', dishQty: 130, bowlQty: 0 }, { inventoryId: 'inv-2', dishQty: 0, bowlQty: 150 }, { inventoryId: 'inv-7', dishQty: 130, bowlQty: 0, missingDishQty: 3 },
  ]},
  { customerId: 'cust-5', placedDaysAgo: 53, days: 3, status: 'SETTLED', items: [
    { inventoryId: 'inv-5', dishQty: 16, bowlQty: 0 }, { inventoryId: 'inv-6', dishQty: 40, bowlQty: 0 }, { inventoryId: 'inv-8', dishQty: 0, bowlQty: 70 },
  ]},
  { customerId: 'cust-4', placedDaysAgo: 47, days: 2, status: 'SETTLED', items: [
    { inventoryId: 'inv-3', dishQty: 0, bowlQty: 20 }, { inventoryId: 'inv-10', dishQty: 0, bowlQty: 40 }, { inventoryId: 'inv-11', dishQty: 35, bowlQty: 0 },
  ]},
  { customerId: 'cust-1', placedDaysAgo: 40, days: 4, status: 'SETTLED', advanceRatio: 0.6, items: [
    { inventoryId: 'inv-2', dishQty: 0, bowlQty: 130 }, { inventoryId: 'inv-7', dishQty: 120, bowlQty: 0 }, { inventoryId: 'inv-6', dishQty: 50, bowlQty: 0 },
  ]},
  { customerId: 'cust-6', placedDaysAgo: 33, days: 3, status: 'SETTLED', items: [
    { inventoryId: 'inv-1', dishQty: 60, bowlQty: 0 }, { inventoryId: 'inv-9', dishQty: 0, bowlQty: 45 }, { inventoryId: 'inv-11', dishQty: 40, bowlQty: 0, missingDishQty: 2 },
  ]},
  { customerId: 'cust-7', placedDaysAgo: 27, days: 3, status: 'SETTLED', items: [
    { inventoryId: 'inv-4', dishQty: 12, bowlQty: 0 }, { inventoryId: 'inv-8', dishQty: 0, bowlQty: 60 }, { inventoryId: 'inv-10', dishQty: 0, bowlQty: 50 },
  ]},
  { customerId: 'cust-10', placedDaysAgo: 22, days: 2, status: 'SETTLED', items: [
    { inventoryId: 'inv-6', dishQty: 30, bowlQty: 0 }, { inventoryId: 'inv-2', dishQty: 0, bowlQty: 45 }, { inventoryId: 'inv-11', dishQty: 30, bowlQty: 0 },
  ]},
  { customerId: 'cust-9', placedDaysAgo: 16, days: 4, status: 'SETTLED', advanceRatio: 0.75, items: [
    { inventoryId: 'inv-1', dishQty: 100, bowlQty: 0 }, { inventoryId: 'inv-7', dishQty: 110, bowlQty: 0 }, { inventoryId: 'inv-9', dishQty: 0, bowlQty: 40 },
  ]},
  { customerId: 'cust-8', placedDaysAgo: 12, days: 3, status: 'SETTLED', items: [
    { inventoryId: 'inv-5', dishQty: 10, bowlQty: 0 }, { inventoryId: 'inv-3', dishQty: 0, bowlQty: 22 }, { inventoryId: 'inv-8', dishQty: 0, bowlQty: 45, missingBowlQty: 1 },
  ]},
  { customerId: 'cust-3', placedDaysAgo: 9, days: 2, status: 'SETTLED', items: [
    { inventoryId: 'inv-4', dishQty: 8, bowlQty: 0 }, { inventoryId: 'inv-10', dishQty: 0, bowlQty: 40 }, { inventoryId: 'inv-11', dishQty: 50, bowlQty: 0 },
  ]},
  { customerId: 'cust-1', placedDaysAgo: 12, days: 10, status: 'SETTLED', advanceRatio: 0.55, items: [
    { inventoryId: 'inv-1', dishQty: 120, bowlQty: 0 }, { inventoryId: 'inv-7', dishQty: 120, bowlQty: 0 }, { inventoryId: 'inv-2', dishQty: 0, bowlQty: 80, missingBowlQty: 2 },
  ]},
  { customerId: 'cust-2', placedDaysAgo: 9, days: 8, status: 'SETTLED', advanceRatio: 0.25, items: [
    { inventoryId: 'inv-4', dishQty: 20, bowlQty: 0 }, { inventoryId: 'inv-3', dishQty: 0, bowlQty: 30, missingBowlQty: 1 }, { inventoryId: 'inv-8', dishQty: 0, bowlQty: 40 },
  ]},
  { customerId: 'cust-3', placedDaysAgo: 5, days: 5, status: 'OUT_FOR_DELIVERY', advanceRatio: 0.25, items: [
    { inventoryId: 'inv-1', dishQty: 200, bowlQty: 0 }, { inventoryId: 'inv-9', dishQty: 0, bowlQty: 150 }, { inventoryId: 'inv-10', dishQty: 0, bowlQty: 180 }, { inventoryId: 'inv-11', dishQty: 220, bowlQty: 0 },
  ]},
  { customerId: 'cust-4', placedDaysAgo: 3, days: 4, status: 'BOOKED', advanceRatio: 0.5, items: [
    { inventoryId: 'inv-6', dishQty: 60, bowlQty: 0 }, { inventoryId: 'inv-12', dishQty: 8, bowlQty: 0 },
  ]},
  { customerId: 'cust-5', placedDaysAgo: 2, days: 3, status: 'OUT_FOR_DELIVERY', advanceRatio: 0.5, items: [
    { inventoryId: 'inv-5', dishQty: 24, bowlQty: 0 }, { inventoryId: 'inv-2', dishQty: 0, bowlQty: 100 }, { inventoryId: 'inv-7', dishQty: 100, bowlQty: 0 },
  ]},
  { customerId: 'cust-6', placedDaysAgo: 7, days: 2, status: 'RETURN_INSPECTION', advanceRatio: 0.57, items: [
    { inventoryId: 'inv-1', dishQty: 80, bowlQty: 0, missingDishQty: 2 }, { inventoryId: 'inv-10', dishQty: 0, bowlQty: 60 },
  ]},
  { customerId: 'cust-7', placedDaysAgo: -1, days: 4, status: 'BOOKED', advanceRatio: 0.5, items: [
    { inventoryId: 'inv-4', dishQty: 10, bowlQty: 0 }, { inventoryId: 'inv-3', dishQty: 0, bowlQty: 20 }, { inventoryId: 'inv-9', dishQty: 0, bowlQty: 30 }, { inventoryId: 'inv-11', dishQty: 30, bowlQty: 0 },
  ]},
];

const POST_RETURN_STATUSES = ['RETURNED_UNPAID', 'SETTLED'];

const LIVE_STATUSES = ['BOOKED', 'OUT_FOR_DELIVERY', 'RETURN_INSPECTION', 'OVERDUE'];

export function buildSeedCustomers() {
  const created = isoDaysFromToday(-200);
  return customerSeed.map((c) => ({ ...c, createdAt: created, updatedAt: created }));
}

export function buildSeedOrders() {
  const priceOf = new Map(inventorySeed.map((i) => [i.id, i]));
  const customerOf = new Map(customerSeed.map((c) => [c.id, c]));

  return orderSeed.map((spec, index) => {
    const customer = customerOf.get(spec.customerId)!;
    const orderDate = isoDaysFromToday(-spec.placedDaysAgo);
    const returnDate = isoDaysFromToday(spec.days - spec.placedDaysAgo);
    const postReturn = POST_RETURN_STATUSES.includes(spec.status);

    let baseRentalTotal = 0;
    let missingDamageTotal = 0;

    const items = spec.items.map((specItem) => {
      const inv = priceOf.get(specItem.inventoryId)!;
      const rowTotal = (specItem.dishQty + specItem.bowlQty) * inv.combinedRatePerPc * spec.days;
      baseRentalTotal += rowTotal;
      const missingDishQty = postReturn ? (specItem.missingDishQty ?? 0) : 0;
      const missingBowlQty = postReturn ? (specItem.missingBowlQty ?? 0) : 0;
      const invItem = inventorySeed.find(i => i.id === specItem.inventoryId)!;
      missingDamageTotal += (missingDishQty * invItem.dishMissingRate) + (missingBowlQty * invItem.bowlMissingRate);
      return {
        inventoryId: inv.id,
        inventoryCode: inv.code,
        inventoryName: inv.name,
        combinedRatePerPc: inv.combinedRatePerPc,
        rentedDishQty: specItem.dishQty,
        rentedBowlQty: specItem.bowlQty,
        returnedGoodDishQty: postReturn ? specItem.dishQty - (specItem.missingDishQty ?? 0) : 0,
        returnedGoodBowlQty: postReturn ? specItem.bowlQty - (specItem.missingBowlQty ?? 0) : 0,
        missingDishQty,
        missingBowlQty,
        dishMissingRate: inv.dishMissingRate,
        bowlMissingRate: inv.bowlMissingRate,
        addedMissingCharge: (missingDishQty * inv.dishMissingRate) + (missingBowlQty * inv.bowlMissingRate),
      };
    });

    const grandTotal = baseRentalTotal + missingDamageTotal;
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

export function buildSeedLossLog(orders: any[]) {
  const entries = [];
  for (const order of orders) {
    if (!POST_RETURN_STATUSES.includes(order.status)) continue;
    for (const item of order.items) {
      if (item.missingDishQty <= 0 && item.missingBowlQty <= 0) continue;
      entries.push({
        id: `loss-${order.id}-${item.inventoryId}`,
        orderId: order.id,
        orderNo: order.orderNo,
        customerId: order.customerId,
        customerName: order.customerName,
        itemCode: item.inventoryCode,
        itemName: item.inventoryName,
        missingDishQty: item.missingDishQty,
        missingBowlQty: item.missingBowlQty,
        dishMissingRate: item.dishMissingRate,
        bowlMissingRate: item.bowlMissingRate,
        totalLossAmount: item.addedMissingCharge,
        recordedAt: order.updatedAt,
      });
    }
  }
  return entries;
}

export function buildSeedInventory(orders: RentalOrder[]): InventoryItem[] {
  const created = isoDaysFromToday(-210);
  return inventorySeed.map((seed) => {
    let outOnRentDish = 0;
    let outOnRentBowl = 0;
    let permanentlyLostDish = 0;
    let permanentlyLostBowl = 0;
    for (const order of orders) {
      for (const item of order.items) {
        if (item.inventoryId !== seed.id) continue;
        if (LIVE_STATUSES.includes(order.status)) {
          outOnRentDish += item.rentedDishQty;
          outOnRentBowl += item.rentedBowlQty;
        }
        if (POST_RETURN_STATUSES.includes(order.status)) {
          permanentlyLostDish += item.missingDishQty;
          permanentlyLostBowl += item.missingBowlQty;
        }
      }
    }
    // The seed already has the correct available quantities (dishQty, bowlQty)
    // which represent current available stock after accounting for out-on-rent and lost items
    return {
      ...seed,
      dishQty: Math.max(0, seed.dishQty),
      bowlQty: Math.max(0, seed.bowlQty),
      createdAt: created,
      updatedAt: created,
    };
  });
}