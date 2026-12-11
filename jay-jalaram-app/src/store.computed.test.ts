import { describe, it, expect } from 'vitest';
import {
  getEffectiveStatusPure as getEffectiveStatus,
  getMonthlyRevenuePure as getMonthlyRevenue,
  getTopRentedItemsPure as getTopRentedItems,
  getDashboardKPIsPure as getDashboardKPIs,
} from './store';
import type { RentalOrder, InventoryItem } from './types';

function makeOrder(overrides: Partial<RentalOrder> = {}): RentalOrder {
  const future = new Date();
  future.setDate(future.getDate() + 10);
  return {
    id: 'ord-1',
    orderNo: 'ORD-001',
    customerId: 'cust-1',
    customerName: 'Test Customer',
    customerPhone: '9876543210',
    customerAddress: '123 Test St',
    orderDate: future.toISOString().slice(0, 10),
    returnDate: future.toISOString().slice(0, 10),
    durationDays: 4,
    status: 'BOOKED',
    items: [
      { inventoryId: 'inv-1', inventoryCode: 'DSH-01', inventoryName: 'Steel Plate', rentedPrice: 10, rentedQty: 2, returnedGoodQty: 2, missingQty: 0, missingChargeRate: 50, addedMissingCharge: 0 },
    ],
    baseRentalTotal: 80,
    missingDamageTotal: 0,
    grandTotal: 80,
    advancePaid: 20,
    balanceDue: 60,
    createdAt: future.toISOString(),
    updatedAt: future.toISOString(),
    ...overrides,
  };
}

function makeInventory(overrides: Partial<InventoryItem> = {}): InventoryItem {
  return {
    id: 'inv-1',
    code: 'DSH-01',
    name: 'Steel Plate',
    totalQty: 10,
    availableQty: 8,
    rentedPrice: 10,
    missingCharge: 50,
    createdAt: '2026-12-01T10:00:00Z',
    updatedAt: '2026-12-01T10:00:00Z',
    ...overrides,
  };
}

describe('store computed views', () => {
  describe('getEffectiveStatus', () => {
    it('returns OVERDUE for BOOKED past return date', () => {
      const order = makeOrder({ status: 'BOOKED', returnDate: '2020-01-01' });
      expect(getEffectiveStatus(order)).toBe('OVERDUE');
    });

    it('returns OVERDUE for OUT_FOR_DELIVERY past return date', () => {
      const order = makeOrder({ status: 'OUT_FOR_DELIVERY', returnDate: '2020-01-01' });
      expect(getEffectiveStatus(order)).toBe('OVERDUE');
    });

    it('returns original status for future return date', () => {
      const future = new Date();
      future.setDate(future.getDate() + 10);
      const order = makeOrder({ status: 'BOOKED', returnDate: future.toISOString().slice(0, 10) });
      expect(getEffectiveStatus(order)).toBe('BOOKED');
    });

    it('returns SETTLED unchanged', () => {
      const order = makeOrder({ status: 'SETTLED', returnDate: '2020-01-01' });
      expect(getEffectiveStatus(order)).toBe('SETTLED');
    });
  });

  describe('getMonthlyRevenue', () => {
    it('aggregates by month correctly', () => {
      const orders = [
        makeOrder({ createdAt: '2026-12-01T10:00:00Z', baseRentalTotal: 100, missingDamageTotal: 10, grandTotal: 110 }),
        makeOrder({ createdAt: '2026-12-15T10:00:00Z', baseRentalTotal: 200, missingDamageTotal: 20, grandTotal: 220 }),
        makeOrder({ createdAt: '2026-11-01T10:00:00Z', baseRentalTotal: 50, missingDamageTotal: 5, grandTotal: 55 }),
      ];
      const revenue = getMonthlyRevenue(orders);
      const dec = revenue.find(r => r.month === 'Dec 26');
      const nov = revenue.find(r => r.month === 'Nov 26');
      expect(dec?.baseRental).toBe(300);
      expect(dec?.missingDamage).toBe(30);
      expect(dec?.total).toBe(330);
      expect(dec?.orderCount).toBe(2);
      expect(nov?.baseRental).toBe(50);
      expect(nov?.orderCount).toBe(1);
    });

    it('returns 6 months including empty months', () => {
      const orders = [makeOrder({ createdAt: '2026-12-01T10:00:00Z' })];
      const revenue = getMonthlyRevenue(orders);
      expect(revenue.length).toBe(6);
    });
  });

  describe('getTopRentedItems', () => {
    it('counts quantities across orders', () => {
      const orders = [
        makeOrder({ items: [{ inventoryId: 'inv-1', inventoryCode: 'DSH-01', inventoryName: 'Steel Plate', rentedPrice: 10, rentedQty: 3, returnedGoodQty: 3, missingQty: 0, missingChargeRate: 50, addedMissingCharge: 0 }] }),
        makeOrder({ items: [{ inventoryId: 'inv-1', inventoryCode: 'DSH-01', inventoryName: 'Steel Plate', rentedPrice: 10, rentedQty: 2, returnedGoodQty: 2, missingQty: 0, missingChargeRate: 50, addedMissingCharge: 0 }] }),
        makeOrder({ items: [{ inventoryId: 'inv-2', inventoryCode: 'BOWL-01', inventoryName: 'Ceramic Bowl', rentedPrice: 8, rentedQty: 10, returnedGoodQty: 10, missingQty: 0, missingChargeRate: 40, addedMissingCharge: 0 }] }),
      ];
      const top = getTopRentedItems(orders);
      expect(top[0].code).toBe('BOWL-01');
      expect(top[0].timesRented).toBe(10);
      expect(top[1].code).toBe('DSH-01');
      expect(top[1].timesRented).toBe(5); // 3+2
    });

    it('calculates percentage relative to max', () => {
      const orders = [
        makeOrder({ items: [{ inventoryId: 'inv-1', inventoryCode: 'A', inventoryName: 'A', rentedPrice: 10, rentedQty: 10, returnedGoodQty: 10, missingQty: 0, missingChargeRate: 50, addedMissingCharge: 0 }] }),
        makeOrder({ items: [{ inventoryId: 'inv-2', inventoryCode: 'B', inventoryName: 'B', rentedPrice: 10, rentedQty: 5, returnedGoodQty: 5, missingQty: 0, missingChargeRate: 50, addedMissingCharge: 0 }] }),
      ];
      const top = getTopRentedItems(orders);
      expect(top[0].percentage).toBe(100);
      expect(top[1].percentage).toBe(50);
    });
  });

  describe('getDashboardKPIs', () => {
    it('calculates correct totals', () => {
      const orders = [
        makeOrder({ grandTotal: 100, balanceDue: 50, status: 'BOOKED' }),
        makeOrder({ grandTotal: 200, balanceDue: 0, status: 'SETTLED' }),
        makeOrder({ grandTotal: 50, balanceDue: 50, status: 'OUT_FOR_DELIVERY' }),
      ];
      const inventory = [
        makeInventory({ totalQty: 10, availableQty: 6 }),
        makeInventory({ totalQty: 20, availableQty: 20 }),
      ];
      const kpis = getDashboardKPIs(orders, inventory);
      expect(kpis.totalRevenue).toBe(350);
      expect(kpis.activeOrdersOut).toBe(2); // BOOKED + OUT_FOR_DELIVERY
      expect(kpis.pendingBalanceDues).toBe(100);
      expect(kpis.itemsOut).toBe(4); // (10-6) + (20-20)
      expect(kpis.itemsAvailable).toBe(26);
    });

    it('flags low stock correctly', () => {
      const inventory = [
        makeInventory({ totalQty: 10, availableQty: 1 }), // 10% < 20%
        makeInventory({ totalQty: 100, availableQty: 15 }), // 15% < 20%
        makeInventory({ totalQty: 50, availableQty: 20 }), // 40% OK
      ];
      const kpis = getDashboardKPIs([], inventory);
      expect(kpis.lowStockCount).toBe(2);
    });
  });
});

// Need to update store.ts to export pure functions for testing