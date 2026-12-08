import type {
  InventoryItem,
  Customer,
  RentalOrder,
  LossLogEntry,
  MonthlyRevenue,
  CustomerSummary,
  InventorySummary,
  OrderListViewItem,
  DashboardKPIs,
  OrderStatus,
  TopRentedItem,
} from './types';
import { seedInventory, seedCustomers, seedOrders, seedLossLog, seedMonthlyRevenue } from './seed';
import { generateOrderNo } from './lib/utils';

// ===========================
// In-memory store with localStorage persistence
// ===========================

const STORAGE_KEY = 'jay-jalaram-store';

interface StoreState {
  inventory: InventoryItem[];
  customers: Customer[];
  orders: RentalOrder[];
  lossLog: LossLogEntry[];
  version: number;
}

function defaultState(): StoreState {
  return {
    inventory: seedInventory,
    customers: seedCustomers,
    orders: seedOrders,
    lossLog: seedLossLog,
    version: 1,
  };
}

function loadState(): StoreState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StoreState;
      if (parsed && typeof parsed.version === 'number') {
        return parsed;
      }
    }
  } catch {}
  return defaultState();
}

function saveState(state: StoreState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {}
}

let state = loadState();

// Expose current state (read-only copy)
export function getState(): StoreState {
  return structuredClone(state);
}

// Reset to seed
export function resetState(): void {
  state = defaultState();
  saveState(state);
}

// ===========================
// Inventory operations
// ===========================

export function getInventory(): InventoryItem[] {
  return state.inventory;
}

export function getInventoryItem(id: string): InventoryItem | undefined {
  return state.inventory.find((i) => i.id === id);
}

export function addInventory(item: Omit<InventoryItem, 'id' | 'createdAt' | 'updatedAt'>): InventoryItem {
  const now = new Date().toISOString();
  const newItem: InventoryItem = {
    ...item,
    id: `inv-${Date.now()}`,
    createdAt: now,
    updatedAt: now,
  };
  state.inventory.push(newItem);
  saveState(state);
  return newItem;
}

export function updateInventory(
  id: string,
  patch: Partial<Pick<InventoryItem, 'code' | 'name' | 'totalQty' | 'availableQty' | 'rentedPrice' | 'missingCharge'>>,
): InventoryItem | undefined {
  const item = state.inventory.find((i) => i.id === id);
  if (!item) return undefined;
  const updated: InventoryItem = {
    ...item,
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  Object.assign(state.inventory, state.inventory.map((i) => (i.id === id ? updated : i)));
  // If total qty changed, ensure available never exceeds total
  if (patch.totalQty !== undefined) {
    updated.availableQty = Math.min(updated.availableQty, updated.totalQty);
  }
  saveState(state);
  return updated;
}

export function deleteInventory(id: string): boolean {
  // Prevent deletion if item is currently out on an active order
  const inUse = state.orders.some(
    (o) =>
      o.status !== 'SETTLED' &&
      o.items.some((i) => i.inventoryId === id),
  );
  if (inUse) return false;
  state.inventory = state.inventory.filter((i) => i.id !== id);
  saveState(state);
  return true;
}

// ===========================
// Customer operations
// ===========================

export function getCustomers(): Customer[] {
  return state.customers;
}

export function getCustomer(id: string): Customer | undefined {
  return state.customers.find((c) => c.id === id);
}

export function addCustomer(c: Omit<Customer, 'id' | 'createdAt' | 'updatedAt'>): Customer {
  const now = new Date().toISOString();
  const newCustomer: Customer = {
    ...c,
    id: `cust-${Date.now()}`,
    createdAt: now,
    updatedAt: now,
  };
  state.customers.push(newCustomer);
  saveState(state);
  return newCustomer;
}

export function updateCustomer(
  id: string,
  patch: Partial<Pick<Customer, 'name' | 'phone' | 'address'>>,
): Customer | undefined {
  const customer = state.customers.find((c) => c.id === id);
  if (!customer) return undefined;
  const updated: Customer = {
    ...customer,
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  Object.assign(state.customers, state.customers.map((c) => (c.id === id ? updated : c)));
  saveState(state);
  return updated;
}

export function deleteCustomer(id: string): boolean {
  // Prevent deletion if customer has any non-settled orders
  const hasActiveOrders = state.orders.some(
    (o) => o.customerId === id && o.status !== 'SETTLED',
  );
  if (hasActiveOrders) return false;
  state.customers = state.customers.filter((c) => c.id !== id);
  saveState(state);
  return true;
}

// ===========================
// Order operations
// ===========================

export function getOrders(): RentalOrder[] {
  return state.orders;
}

export function getOrder(id: string): RentalOrder | undefined {
  return state.orders.find((o) => o.id === id);
}

export function createOrder(
  input: {
    customerId: string;
    customerName: string;
    customerPhone: string;
    customerAddress: string;
    orderDate: string;
    returnDate: string;
    items: Array<{
      inventoryId: string;
      inventoryCode: string;
      inventoryName: string;
      rentedQty: number;
      returnedGoodQty: number;
      missingQty: number;
      missingChargeRate: number;
    }>;
    advancePaid: number;
  },
): RentalOrder {
  const now = new Date().toISOString();
  const existingNos = state.orders.map((o) => o.orderNo);
  const orderNo = generateOrderNo(existingNos);

  const durationDays = Math.max(1, Math.ceil(
    (new Date(input.returnDate).getTime() - new Date(input.orderDate).getTime()) / (24 * 60 * 60 * 1000),
  ));

  let baseRentalTotal = 0;
  const orderItems = input.items.map((item) => {
    const rentedPrice = getInventoryItem(item.inventoryId)?.rentedPrice || 0;
    const rowTotal = item.rentedQty * rentedPrice * durationDays;
    baseRentalTotal += rowTotal;
    return {
      ...item,
      rentedPrice,
      addedMissingCharge: 0,
    };
  });

  const grandTotal = baseRentalTotal;
  const balanceDue = Math.max(0, grandTotal - input.advancePaid);

  const order: RentalOrder = {
    id: `ord-${Date.now()}`,
    orderNo,
    customerId: input.customerId,
    customerName: input.customerName,
    customerPhone: input.customerPhone,
    customerAddress: input.customerAddress,
    orderDate: input.orderDate,
    returnDate: input.returnDate,
    durationDays,
    status: 'BOOKED',
    items: orderItems,
    baseRentalTotal,
    missingDamageTotal: 0,
    grandTotal,
    advancePaid: input.advancePaid,
    balanceDue,
    createdAt: now,
    updatedAt: now,
  };

  state.orders.push(order);

  // Deduct from inventory available stock
  for (const item of order.items) {
    const inv = getInventoryItem(item.inventoryId);
    if (inv) {
      inv.availableQty = Math.max(0, inv.availableQty - item.rentedQty);
      inv.updatedAt = now;
    }
  }

  saveState(state);
  return order;
}

export function updateOrderStatus(id: string, status: OrderStatus): RentalOrder | undefined {
  const order = state.orders.find((o) => o.id === id);
  if (!order) return undefined;
  order.status = status;
  order.updatedAt = new Date().toISOString();
  saveState(state);
  return order;
}

export function confirmReturn(id: string, returnDetails: Array<{ inventoryId: string; returnedGoodQty: number }>): RentalOrder | undefined {
  const order = state.orders.find((o) => o.id === id);
  if (!order) return undefined;

  if (order.status === 'SETTLED') return order;

  // Recalculate missing charges based on return details
  let missingDamageTotal = 0;
  const updatedItems = order.items.map((item) => {
    const detail = returnDetails.find((r) => r.inventoryId === item.inventoryId);
    const returnedGood = detail ? detail.returnedGoodQty : item.rentedQty;
    const missingQty = Math.max(0, item.rentedQty - returnedGood);
    const addedMissingCharge = missingQty * item.missingChargeRate;
    missingDamageTotal += addedMissingCharge;
    return {
      ...item,
      returnedGoodQty: returnedGood,
      missingQty,
      addedMissingCharge,
    };
  });

  const grandTotal = order.baseRentalTotal + missingDamageTotal;
  const balanceDue = Math.max(0, grandTotal - order.advancePaid);

  order.items = updatedItems;
  order.missingDamageTotal = missingDamageTotal;
  order.grandTotal = grandTotal;
  order.balanceDue = balanceDue;
  order.status = 'RETURNED_UNPAID';
  order.updatedAt = new Date().toISOString();

  // Add returned good qty back to inventory
  const now = new Date().toISOString();
  for (const item of order.items) {
    const inv = getInventoryItem(item.inventoryId);
    if (inv) {
      inv.availableQty = Math.min(
        inv.totalQty,
        inv.availableQty + item.returnedGoodQty,
      );
      inv.updatedAt = now;
    }
  }

  // Log missing quantities
  for (const item of order.items) {
    if (item.missingQty > 0) {
      const lossEntry: LossLogEntry = {
        id: `loss-${order.id}-${item.inventoryId}-${Date.now()}`,
        orderId: order.id,
        orderNo: order.orderNo,
        customerId: order.customerId,
        customerName: order.customerName,
        itemCode: item.inventoryCode,
        itemName: item.inventoryName,
        missingQty: item.missingQty,
        missingChargeRate: item.missingChargeRate,
        totalLossAmount: item.addedMissingCharge,
        recordedAt: now,
      };
      state.lossLog.push(lossEntry);
    }
  }

  saveState(state);
  return order;
}

// ===========================
// Computed views
// ===========================

export function getCustomerSummary(customer: Customer): CustomerSummary {
  const customerOrders = state.orders.filter((o) => o.customerId === customer.id);
  const totalOrders = customerOrders.length;
  const totalBusinessValue = customerOrders.reduce((sum, o) => sum + o.grandTotal, 0);
  const pendingDues = customerOrders
    .filter((o) => o.status !== 'SETTLED')
    .reduce((sum, o) => sum + o.balanceDue, 0);
  const latestOrder = customerOrders.sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];

  return {
    id: customer.id,
    name: customer.name,
    phone: customer.phone,
    address: customer.address,
    totalOrders,
    totalBusinessValue,
    pendingDues,
    latestOrderDate: latestOrder?.orderDate || null,
    createdAt: customer.createdAt,
    updatedAt: customer.updatedAt,
  };
}

export function getCustomerSummaries(): CustomerSummary[] {
  return state.customers.map(getCustomerSummary);
}

export function getInventorySummary(item: InventoryItem): InventorySummary {
  const outOnRent = item.totalQty - item.availableQty;
  // Low stock: less than 20% available OR less than 20 units
  const lowStock = item.availableQty < Math.max(20, item.totalQty * 0.2);
  return {
    id: item.id,
    code: item.code,
    name: item.name,
    totalQty: item.totalQty,
    outOnRent,
    availableQty: item.availableQty,
    rentedPrice: item.rentedPrice,
    missingCharge: item.missingCharge,
    lowStock,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  };
}

export function getInventorySummaries(): InventorySummary[] {
  return state.inventory.map(getInventorySummary);
}

export function getOrderListViewItems(): OrderListViewItem[] {
  return state.orders.map((order) => {
    const itemsSummary = order.items
      .map((i) => `${i.inventoryCode} × ${i.rentedQty}`)
      .join(', ');
    const statusLabel = getOrderStatusLabel(order.status);
    return {
      id: order.id,
      orderNo: order.orderNo,
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      orderDate: order.orderDate,
      returnDate: order.returnDate,
      durationDays: order.durationDays,
      itemsSummary,
      baseTotal: order.baseRentalTotal,
      missingDamageExtra: order.missingDamageTotal,
      grandTotal: order.grandTotal,
      status: order.status,
      statusLabel,
      createdAt: order.createdAt,
    };
  });
}

export function getDashboardKPIs(): DashboardKPIs {
  const activeOrders = state.orders.filter(
    (o) => o.status !== 'SETTLED' && o.status !== 'RETURNED_UNPAID',
  );
  const activeOut = state.orders.filter(
    (o) => ['BOOKED', 'DISPATCHED', 'OUT_FOR_DELIVERY'].includes(o.status),
  );
  const pendingBalance = activeOrders.reduce((sum, o) => sum + o.balanceDue, 0);
  let itemsOut = 0;
  let itemsAvailable = 0;
  for (const inv of state.inventory) {
    itemsOut += inv.totalQty - inv.availableQty;
    itemsAvailable += inv.availableQty;
  }
  const totalRevenue = state.orders.reduce((sum, o) => sum + o.grandTotal, 0);
  const lowStock = state.inventory.filter((i) => i.availableQty < Math.max(20, i.totalQty * 0.2)).length;

  return {
    totalRevenue,
    activeOrdersOut: activeOut.length,
    pendingBalanceDues: pendingBalance,
    itemsOut,
    itemsAvailable,
    lowStockCount: lowStock,
  };
}

export function getTopRentedItems(): TopRentedItem[] {
  const counts: Record<string, { count: number; name: string; code: string }> = {};
  for (const order of state.orders) {
    for (const item of order.items) {
      if (!counts[item.inventoryCode]) {
        counts[item.inventoryCode] = { count: 0, name: item.inventoryName, code: item.inventoryCode };
      }
      counts[item.inventoryCode].count += item.rentedQty;
    }
  }
  const items = Object.values(counts);
  const maxCount = Math.max(...items.map((i) => i.count), 1);
  return items
    .map((i) => ({
      code: i.code,
      name: i.name,
      timesRented: i.count,
      percentage: (i.count / maxCount) * 100,
    }))
    .sort((a, b) => b.timesRented - a.timesRented)
    .slice(0, 6);
}

export function getMonthlyRevenue(): MonthlyRevenue[] {
  return seedMonthlyRevenue;
}

export function getLossLog(): LossLogEntry[] {
  return state.lossLog;
}

export function getOrderStatusLabel(status: OrderStatus): string {
  const labels: Record<OrderStatus, string> = {
    BOOKED: 'Booked',
    DISPATCHED: 'Dispatched',
    OUT_FOR_DELIVERY: 'Out for Delivery',
    RETURN_INSPECTION: 'Return Inspection',
    RETURNED_UNPAID: 'Returned (Unpaid)',
    SETTLED: 'Settled',
    OVERDUE: 'Overdue',
  };
  return labels[status];
}

export function getStatusBadgeVariant(status: OrderStatus): 'terracotta' | 'peacock' | 'gold' | 'kumkum' | 'outline' {
  const variants: Record<OrderStatus, 'terracotta' | 'peacock' | 'gold' | 'kumkum' | 'outline'> = {
    BOOKED: 'gold',
    DISPATCHED: 'terracotta',
    OUT_FOR_DELIVERY: 'terracotta',
    RETURN_INSPECTION: 'gold',
    RETURNED_UNPAID: 'kumkum',
    SETTLED: 'peacock',
    OVERDUE: 'kumkum',
  };
  return variants[status];
}
