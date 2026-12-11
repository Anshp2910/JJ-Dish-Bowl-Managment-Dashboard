// ===========================
// Core Data Types — Jay Jalaram Rentals
// ===========================
// All currency amounts are stored as integer paise (1/100 rupee)
// to avoid floating-point precision issues. Use formatPaise/parsePaise
// for display/input conversion.

export type Paise = number & { readonly __brand: unique symbol };

export interface InventoryItem {
  id: string;
  code: string;
  name: string;
  /** Total pieces owned by the godown (never changes on rental movement). */
  totalQty: number;
  /** Pieces physically in the godown right now. */
  availableQty: number;
  /** Daily rent per piece, in paise. */
  rentedPrice: number;
  /** Replacement penalty per missing/broken piece, in paise. */
  missingCharge: number;
  createdAt: string;
  updatedAt: string;
}

export interface Customer {
  id: string;
  name: string;
  /** Normalised 10-digit Indian mobile number. */
  phone: string;
  address: string;
  createdAt: string;
  updatedAt: string;
}

export type OrderStatus =
  | 'BOOKED'
  | 'OUT_FOR_DELIVERY'
  | 'RETURN_INSPECTION'
  | 'RETURNED_UNPAID'
  | 'SETTLED'
  | 'OVERDUE';

export interface OrderItem {
  inventoryId: string;
  inventoryCode: string;
  inventoryName: string;
  /** Daily rent per piece, snapshotted at booking time, in paise. */
  rentedPrice: number;
  rentedQty: number;
  returnedGoodQty: number;
  missingQty: number;
  missingChargeRate: number;
  addedMissingCharge: number;
}

export interface RentalOrder {
  id: string;
  orderNo: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  orderDate: string;
  returnDate: string;
  durationDays: number;
  status: OrderStatus;
  items: OrderItem[];
  baseRentalTotal: number;
  missingDamageTotal: number;
  grandTotal: number;
  advancePaid: number;
  balanceDue: number;
  settledAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LossLogEntry {
  id: string;
  orderId: string;
  orderNo: string;
  customerId: string;
  customerName: string;
  itemCode: string;
  itemName: string;
  missingQty: number;
  missingChargeRate: number;
  totalLossAmount: number;
  recordedAt: string;
}

export interface MonthlyRevenue {
  month: string;
  baseRental: number;
  missingDamage: number;
  total: number;
  orderCount: number;
}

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

export interface OrderListViewItem {
  id: string;
  orderNo: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  orderDate: string;
  returnDate: string;
  durationDays: number;
  itemsSummary: string;
  baseTotal: number;
  missingDamageExtra: number;
  grandTotal: number;
  balanceDue: number;
  status: OrderStatus;
  statusLabel: string;
  createdAt: string;
}

export interface DashboardKPIs {
  totalRevenue: number;
  activeOrdersOut: number;
  pendingBalanceDues: number;
  itemsOut: number;
  itemsAvailable: number;
  lowStockCount: number;
}

export interface TopRentedItem {
  code: string;
  name: string;
  timesRented: number;
  percentage: number;
}