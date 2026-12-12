// ===========================
// Core Data Types — Jay Jalaram Rentals (Dish & Bowl Inventory)
// ===========================

export interface InventoryItem {
  id: string;
  code: string;
  name: string;
  /** Available dish pieces in the godown right now. */
  dishQty: number;
  /** Available bowl pieces in the godown right now. */
  bowlQty: number;
  /** Combined daily rent per piece (dish or bowl), in ₹. */
  combinedRatePerPc: number;
  /** Replacement penalty per missing/broken dish piece, in ₹. */
  dishMissingRate: number;
  /** Replacement penalty per missing/broken bowl piece, in ₹. */
  bowlMissingRate: number;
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
  /** Combined daily rent per piece, snapshotted at booking time (editable per order). */
  combinedRatePerPc: number;
  /** Number of dish pieces rented out. */
  rentedDishQty: number;
  /** Number of bowl pieces rented out. */
  rentedBowlQty: number;
  /** Number of dish pieces returned in good condition. */
  returnedGoodDishQty: number;
  /** Number of bowl pieces returned in good condition. */
  returnedGoodBowlQty: number;
  /** Number of missing/broken dish pieces. */
  missingDishQty: number;
  /** Number of missing/broken bowl pieces. */
  missingBowlQty: number;
  /** Missing charge rate per dish piece, snapshotted from inventory. */
  dishMissingRate: number;
  /** Missing charge rate per bowl piece, snapshotted from inventory. */
  bowlMissingRate: number;
  /** Total missing/damage charge for this line (dish + bowl). */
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
  /** Missing dish pieces. */
  missingDishQty: number;
  /** Missing bowl pieces. */
  missingBowlQty: number;
  /** Missing charge rate per dish piece. */
  dishMissingRate: number;
  /** Missing charge rate per bowl piece. */
  bowlMissingRate: number;
  /** Total loss amount (dish + bowl). */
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

export interface TopRentedItem {
  code: string;
  name: string;
  /** Total pieces rented (dishes + bowls). */
  timesRented: number;
  percentage: number;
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
  /** Total dish pieces owned (dishQty + out on rent + lost). */
  totalDishQty: number;
  /** Total bowl pieces owned (bowlQty + out on rent + lost). */
  totalBowlQty: number;
  /** Dish pieces currently out on rent. */
  dishOutOnRent: number;
  /** Bowl pieces currently out on rent. */
  bowlOutOnRent: number;
  /** Available dish pieces in godown. */
  dishQty: number;
  /** Available bowl pieces in godown. */
  bowlQty: number;
  /** Combined daily rent per piece. */
  combinedRatePerPc: number;
  /** Missing charge rate per dish piece. */
  dishMissingRate: number;
  /** Missing charge rate per bowl piece. */
  bowlMissingRate: number;
  /** True if either dish or bowl stock is low. */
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
  /** Total pieces out (dishes + bowls). */
  itemsOut: number;
  /** Total pieces available (dishes + bowls). */
  itemsAvailable: number;
  lowStockCount: number;
}
