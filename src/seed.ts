import type { InventoryItem, Customer, RentalOrder, LossLogEntry, MonthlyRevenue, OrderStatus } from './types';

// ===========================
// Seed Data — Realistic Indian Dish & Bowl Rental
// ===========================

const today = new Date();
const daysAgo = (n: number) => {
  const d = new Date(today);
  d.setDate(d.getDate() - n);
  return d.toISOString();
};
const daysFromNow = (n: number) => {
  const d = new Date(today);
  d.setDate(d.getDate() + n);
  return d.toISOString();
};

export const seedInventory: InventoryItem[] = [
  {
    id: 'inv-1',
    code: 'DSH-01',
    name: 'Full Steel Thali Set (4-piece)',
    totalQty: 240,
    availableQty: 240,
    rentedPrice: 45,
    missingCharge: 350,
    createdAt: daysAgo(60),
    updatedAt: daysAgo(60),
  },
  {
    id: 'inv-2',
    code: 'DSH-02',
    name: 'Small Steel Katori Bowl',
    totalQty: 500,
    availableQty: 500,
    rentedPrice: 12,
    missingCharge: 80,
    createdAt: daysAgo(60),
    updatedAt: daysAgo(60),
  },
  {
    id: 'inv-3',
    code: 'DSH-03',
    name: 'Medium Steel Serving Bowl',
    totalQty: 120,
    availableQty: 120,
    rentedPrice: 35,
    missingCharge: 220,
    createdAt: daysAgo(60),
    updatedAt: daysAgo(60),
  },
  {
    id: 'inv-4',
    code: 'DSH-04',
    name: 'Large Stainless Steel Patila (Curd/Prasad)',
    totalQty: 80,
    availableQty: 80,
    rentedPrice: 55,
    missingCharge: 450,
    createdAt: daysAgo(60),
    updatedAt: daysAgo(60),
  },
  {
    id: 'inv-5',
    code: 'DSH-05',
    name: 'Steel Karaahi (Wok) with Lid',
    totalQty: 60,
    availableQty: 60,
    rentedPrice: 70,
    missingCharge: 550,
    createdAt: daysAgo(60),
    updatedAt: daysAgo(60),
  },
  {
    id: 'inv-6',
    code: 'DSH-06',
    name: 'Steel Chaat Thali with Lid',
    totalQty: 150,
    availableQty: 150,
    rentedPrice: 40,
    missingCharge: 300,
    createdAt: daysAgo(60),
    updatedAt: daysAgo(60),
  },
  {
    id: 'inv-7',
    code: 'BWL-01',
    name: 'Melamine Plate (Dinner, 10-inch)',
    totalQty: 400,
    availableQty: 400,
    rentedPrice: 8,
    missingCharge: 60,
    createdAt: daysAgo(60),
    updatedAt: daysAgo(60),
  },
  {
    id: 'inv-8',
    code: 'BWL-02',
    name: 'Melamine Bowl (Soup/Kadhi, 500ml)',
    totalQty: 350,
    availableQty: 350,
    rentedPrice: 6,
    missingCharge: 45,
    createdAt: daysAgo(60),
    updatedAt: daysAgo(60),
  },
  {
    id: 'inv-9',
    code: 'BWL-03',
    name: 'Halwa Bowl (Heavy Steel, 200ml)',
    totalQty: 180,
    availableQty: 180,
    rentedPrice: 15,
    missingCharge: 120,
    createdAt: daysAgo(60),
    updatedAt: daysAgo(60),
  },
  {
    id: 'inv-10',
    code: 'BWL-04',
    name: 'Laddoo/Tilak Bowl (Steel, 100ml)',
    totalQty: 250,
    availableQty: 250,
    rentedPrice: 10,
    missingCharge: 90,
    createdAt: daysAgo(60),
    updatedAt: daysAgo(60),
  },
  {
    id: 'inv-11',
    code: 'DSH-07',
    name: 'Steel Glass (120ml, Prashad)',
    totalQty: 300,
    availableQty: 300,
    rentedPrice: 5,
    missingCharge: 40,
    createdAt: daysAgo(60),
    updatedAt: daysAgo(60),
  },
  {
    id: 'inv-12',
    code: 'DSH-08',
    name: 'Brass Jhari (Flame Lamp)',
    totalQty: 40,
    availableQty: 40,
    rentedPrice: 95,
    missingCharge: 1200,
    createdAt: daysAgo(60),
    updatedAt: daysAgo(60),
  },
];

export const seedCustomers: Customer[] = [
  {
    id: 'cust-1',
    name: 'Sharma Family Wedding',
    phone: '9876543210',
    address: '42, Civil Lines, Meerut, Uttar Pradesh 250001',
    createdAt: daysAgo(45),
    updatedAt: daysAgo(45),
  },
  {
    id: 'cust-2',
    name: 'Gupta Wedding Event',
    phone: '9876543211',
    address: '18, Rajendra Nagar, Lucknow, Uttar Pradesh 226001',
    createdAt: daysAgo(40),
    updatedAt: daysAgo(40),
  },
  {
    id: 'cust-3',
    name: 'Mehta Temple Committee',
    phone: '9876543212',
    address: 'Temple Road, Near Hanuman Mandir, Agra, Uttar Pradesh 282001',
    createdAt: daysAgo(35),
    updatedAt: daysAgo(35),
  },
  {
    id: 'cust-4',
    name: 'Kapoor Puja Samagri',
    phone: '9876543213',
    address: '21-B, Patel Nagar, Kanpur, Uttar Pradesh 208001',
    createdAt: daysAgo(30),
    updatedAt: daysAgo(30),
  },
  {
    id: 'cust-5',
    name: 'Verma Banquet Hall',
    phone: '9876543214',
    address: 'Hall No. 7, Gaurav Complex, Greater Noida, Uttar Pradesh 201306',
    createdAt: daysAgo(25),
    updatedAt: daysAgo(25),
  },
  {
    id: 'cust-6',
    name: 'Singh Rishangiri Ashram',
    phone: '9876543215',
    address: 'Ashram Road, Rishangiri, Bareilly, Uttar Pradesh 243001',
    createdAt: daysAgo(20),
    updatedAt: daysAgo(20),
  },
  {
    id: 'cust-7',
    name: 'Jain Durgapur Function',
    phone: '9876543216',
    address: 'Sector 12, Durgapur, West Bengal 700001',
    createdAt: daysAgo(15),
    updatedAt: daysAgo(15),
  },
  {
    id: 'cust-8',
    name: 'Kumari Mobile Ration Shop',
    phone: '9876543217',
    address: '14, GPO Colony, Aligarh, Uttar Pradesh 202001',
    createdAt: daysAgo(10),
    updatedAt: daysAgo(10),
  },
  {
    id: 'cust-9',
    name: 'New Customer',
    phone: '9999000001',
    address: 'TBD',
    createdAt: daysAgo(2),
    updatedAt: daysAgo(2),
  },
];

export const seedOrders: RentalOrder[] = [
  {
    id: 'ord-1',
    orderNo: 'ORD-1001',
    customerId: 'cust-1',
    customerName: 'Sharma Family Wedding',
    customerPhone: '9876543210',
    customerAddress: '42, Civil Lines, Meerut, Uttar Pradesh 250001',
    orderDate: daysAgo(12),
    returnDate: daysAgo(2),
    durationDays: 10,
    status: 'SETTLED',
    items: [
      {
        inventoryId: 'inv-1',
        inventoryCode: 'DSH-01',
        inventoryName: 'Full Steel Thali Set (4-piece)',
        rentedPrice: 45,
        rentedQty: 120,
        returnedGoodQty: 120,
        missingQty: 0,
        missingChargeRate: 350,
        addedMissingCharge: 0,
      },
      {
        inventoryId: 'inv-2',
        inventoryCode: 'DSH-02',
        inventoryName: 'Small Steel Katori Bowl',
        rentedPrice: 12,
        rentedQty: 180,
        returnedGoodQty: 178,
        missingQty: 2,
        missingChargeRate: 80,
        addedMissingCharge: 160,
      },
      {
        inventoryId: 'inv-7',
        inventoryCode: 'BWL-01',
        inventoryName: 'Melamine Plate (Dinner, 10-inch)',
        rentedPrice: 8,
        rentedQty: 200,
        returnedGoodQty: 200,
        missingQty: 0,
        missingChargeRate: 60,
        addedMissingCharge: 0,
      },
      {
        inventoryId: 'inv-11',
        inventoryCode: 'DSH-07',
        inventoryName: 'Steel Glass (120ml, Prashad)',
        rentedPrice: 5,
        rentedQty: 150,
        returnedGoodQty: 150,
        missingQty: 0,
        missingChargeRate: 40,
        addedMissingCharge: 0,
      },
    ],
    baseRentalTotal: 76400,
    missingDamageTotal: 160,
    grandTotal: 76560,
    advancePaid: 76560,
    balanceDue: 0,
    createdAt: daysAgo(12),
    updatedAt: daysAgo(2),
  },
  {
    id: 'ord-2',
    orderNo: 'ORD-1002',
    customerId: 'cust-2',
    customerName: 'Gupta Wedding Event',
    customerPhone: '9876543211',
    customerAddress: '18, Rajendra Nagar, Lucknow, Uttar Pradesh 226001',
    orderDate: daysAgo(9),
    returnDate: daysAgo(1),
    durationDays: 8,
    status: 'SETTLED',
    items: [
      {
        inventoryId: 'inv-4',
        inventoryCode: 'DSH-04',
        inventoryName: 'Large Stainless Steel Patila (Curd/Prasad)',
        rentedPrice: 55,
        rentedQty: 20,
        returnedGoodQty: 20,
        missingQty: 0,
        missingChargeRate: 450,
        addedMissingCharge: 0,
      },
      {
        inventoryId: 'inv-3',
        inventoryCode: 'DSH-03',
        inventoryName: 'Medium Steel Serving Bowl',
        rentedPrice: 35,
        rentedQty: 30,
        returnedGoodQty: 29,
        missingQty: 1,
        missingChargeRate: 220,
        addedMissingCharge: 220,
      },
    ],
    baseRentalTotal: 18100,
    missingDamageTotal: 220,
    grandTotal: 18320,
    advancePaid: 18320,
    balanceDue: 0,
    createdAt: daysAgo(9),
    updatedAt: daysAgo(1),
  },
  {
    id: 'ord-3',
    orderNo: 'ORD-1003',
    customerId: 'cust-3',
    customerName: 'Mehta Temple Committee',
    customerPhone: '9876543212',
    customerAddress: 'Temple Road, Near Hanuman Mandir, Agra, Uttar Pradesh 282001',
    orderDate: daysAgo(5),
    returnDate: today.toISOString(),
    durationDays: 5,
    status: 'OUT_FOR_DELIVERY',
    items: [
      {
        inventoryId: 'inv-1',
        inventoryCode: 'DSH-01',
        inventoryName: 'Full Steel Thali Set (4-piece)',
        rentedPrice: 45,
        rentedQty: 200,
        returnedGoodQty: 0,
        missingQty: 0,
        missingChargeRate: 350,
        addedMissingCharge: 0,
      },
      {
        inventoryId: 'inv-9',
        inventoryCode: 'BWL-03',
        inventoryName: 'Halwa Bowl (Heavy Steel, 200ml)',
        rentedPrice: 15,
        rentedQty: 150,
        returnedGoodQty: 0,
        missingQty: 0,
        missingChargeRate: 120,
        addedMissingCharge: 0,
      },
      {
        inventoryId: 'inv-10',
        inventoryCode: 'BWL-04',
        inventoryName: 'Laddoo/Tilak Bowl (Steel, 100ml)',
        rentedPrice: 10,
        rentedQty: 180,
        returnedGoodQty: 0,
        missingQty: 0,
        missingChargeRate: 90,
        addedMissingCharge: 0,
      },
      {
        inventoryId: 'inv-11',
        inventoryCode: 'DSH-07',
        inventoryName: 'Steel Glass (120ml, Prashad)',
        rentedPrice: 5,
        rentedQty: 220,
        returnedGoodQty: 0,
        missingQty: 0,
        missingChargeRate: 40,
        addedMissingCharge: 0,
      },
    ],
    baseRentalTotal: 26150,
    missingDamageTotal: 0,
    grandTotal: 26150,
    advancePaid: 18000,
    balanceDue: 8150,
    createdAt: daysAgo(5),
    updatedAt: daysAgo(5),
  },
  {
    id: 'ord-4',
    orderNo: 'ORD-1004',
    customerId: 'cust-4',
    customerName: 'Kapoor Puja Samagri',
    customerPhone: '9876543213',
    customerAddress: '21-B, Patel Nagar, Kanpur, Uttar Pradesh 208001',
    orderDate: daysAgo(3),
    returnDate: daysFromNow(4),
    durationDays: 4,
    status: 'BOOKED',
    items: [
      {
        inventoryId: 'inv-6',
        inventoryCode: 'DSH-06',
        inventoryName: 'Steel Chaat Thali with Lid',
        rentedPrice: 40,
        rentedQty: 60,
        returnedGoodQty: 0,
        missingQty: 0,
        missingChargeRate: 300,
        addedMissingCharge: 0,
      },
      {
        inventoryId: 'inv-12',
        inventoryCode: 'DSH-08',
        inventoryName: 'Brass Jhari (Flame Lamp)',
        rentedPrice: 95,
        rentedQty: 8,
        returnedGoodQty: 0,
        missingQty: 0,
        missingChargeRate: 1200,
        addedMissingCharge: 0,
      },
    ],
    baseRentalTotal: 4320,
    missingDamageTotal: 0,
    grandTotal: 4320,
    advancePaid: 2160,
    balanceDue: 2160,
    createdAt: daysAgo(3),
    updatedAt: daysAgo(3),
  },
  {
    id: 'ord-5',
    orderNo: 'ORD-1005',
    customerId: 'cust-5',
    customerName: 'Verma Banquet Hall',
    customerPhone: '9876543214',
    customerAddress: 'Hall No. 7, Gaurav Complex, Greater Noida, Uttar Pradesh 201306',
    orderDate: daysAgo(2),
    returnDate: daysFromNow(6),
    durationDays: 6,
    status: 'BOOKED',
    items: [
      {
        inventoryId: 'inv-5',
        inventoryCode: 'DSH-05',
        inventoryName: 'Steel Karaahi (Wok) with Lid',
        rentedPrice: 70,
        rentedQty: 24,
        returnedGoodQty: 0,
        missingQty: 0,
        missingChargeRate: 550,
        addedMissingCharge: 0,
      },
      {
        inventoryId: 'inv-8',
        inventoryCode: 'BWL-02',
        inventoryName: 'Melamine Bowl (Soup/Kadhi, 500ml)',
        rentedPrice: 6,
        rentedQty: 100,
        returnedGoodQty: 0,
        missingQty: 0,
        missingChargeRate: 45,
        addedMissingCharge: 0,
      },
    ],
    baseRentalTotal: 4260,
    missingDamageTotal: 0,
    grandTotal: 4260,
    advancePaid: 2130,
    balanceDue: 2130,
    createdAt: daysAgo(2),
    updatedAt: daysAgo(2),
  },
];

export function isoDaysFromToday(days: number): string {
  const d = new Date(today);
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

export const inventorySeed = [
  { id: 'inv-1', code: 'DSH-01', name: 'Full Steel Thali Set (4-piece)', totalQty: 240, rentedPrice: 45, missingCharge: 350 },
  { id: 'inv-2', code: 'DSH-02', name: 'Small Steel Katori Bowl', totalQty: 500, rentedPrice: 12, missingCharge: 80 },
  { id: 'inv-3', code: 'DSH-03', name: 'Medium Steel Serving Bowl', totalQty: 120, rentedPrice: 35, missingCharge: 220 },
  { id: 'inv-4', code: 'DSH-04', name: 'Large Stainless Steel Patila (Curd/Prasad)', totalQty: 80, rentedPrice: 55, missingCharge: 450 },
  { id: 'inv-5', code: 'DSH-05', name: 'Steel Karaahi (Wok) with Lid', totalQty: 60, rentedPrice: 70, missingCharge: 550 },
  { id: 'inv-6', code: 'DSH-06', name: 'Steel Chaat Thali with Lid', totalQty: 150, rentedPrice: 40, missingCharge: 300 },
  { id: 'inv-7', code: 'BWL-01', name: 'Melamine Plate (Dinner, 10-inch)', totalQty: 400, rentedPrice: 8, missingCharge: 60 },
  { id: 'inv-8', code: 'BWL-02', name: 'Melamine Bowl (Soup/Kadhi, 500ml)', totalQty: 350, rentedPrice: 6, missingCharge: 45 },
  { id: 'inv-9', code: 'BWL-03', name: 'Halwa Bowl (Heavy Steel, 200ml)', totalQty: 180, rentedPrice: 15, missingCharge: 120 },
  { id: 'inv-10', code: 'BWL-04', name: 'Laddoo/Tilak Bowl (Steel, 100ml)', totalQty: 250, rentedPrice: 10, missingCharge: 90 },
  { id: 'inv-11', code: 'DSH-07', name: 'Steel Glass (120ml, Prashad)', totalQty: 300, rentedPrice: 5, missingCharge: 40 },
  { id: 'inv-12', code: 'DSH-08', name: 'Brass Jhari (Flame Lamp)', totalQty: 40, rentedPrice: 95, missingCharge: 1200 },
];

// ===========================
// Computed Views
// ===========================

export interface CustomerSummary {
  id: string;
  name: string;
  phone: string;
  address: string;
  totalOrders: number;
  totalBusinessValue: number;
  pendingDues: number;
  latestOrderDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface InventorySummary {
  id: string;
  code: string;
  name: string;
  totalQty: number;
  outOnRent: number;
  availableQty: number;
  rentedPrice: number;
  missingCharge: number;
  lowStock: boolean;
  createdAt: string;
  updatedAt: string;
}

export function buildSeedCustomers(): CustomerSummary[] {
  return seedCustomers.map((cust) => {
    const custOrders = seedOrders.filter((o) => o.customerId === cust.id);
    const totalBusinessValue = custOrders.reduce((sum, o) => sum + o.grandTotal, 0);
    const pendingDues = custOrders.reduce((sum, o) => sum + o.balanceDue, 0);
    const latestOrderDate = custOrders.length ? custOrders[custOrders.length - 1].orderDate : null;
    return {
      ...cust,
      totalOrders: custOrders.length,
      totalBusinessValue,
      pendingDues,
      latestOrderDate,
    };
  });
}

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
        if (order.status === 'RETURNED_UNPAID' || order.status === 'SETTLED') {
          permanentlyLost += item.missingQty;
        }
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

export const seedLossLog = buildSeedLossLog(seedOrders);
export function buildSeedLossLog(orders: RentalOrder[]): LossLogEntry[] {
  return orders
    .filter((o) => o.status === 'SETTLED')
    .flatMap((order) =>
      order.items
        .filter((item) => item.missingQty > 0)
        .map((item) => ({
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
        })),
    );
}

export const seedMonthlyRevenue = buildMonthlyRevenue();
export function buildMonthlyRevenue(): MonthlyRevenue[] {
  const months: MonthlyRevenue[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(today);
    d.setMonth(d.getMonth() - i);
    const monthLabel = d.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
    const monthOrders = seedOrders.filter((o) => {
      const od = new Date(o.createdAt);
      return od.getFullYear() === d.getFullYear() && od.getMonth() === d.getMonth();
    });
    let base = 0;
    let missing = 0;
    for (const o of monthOrders) {
      base += o.baseRentalTotal;
      missing += o.missingDamageTotal;
    }
    months.push({
      month: monthLabel,
      baseRental: base,
      missingDamage: missing,
      total: base + missing,
      orderCount: monthOrders.length,
    });
  }
  return months;
}
