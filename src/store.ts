// ===========================
// Jay Jalaram Rentals — store
//
// Reactive client cache backed by the Express/Postgres API (server.ts).
//   • Getters are SYNCHRONOUS reads of the in-memory cache — components stay simple.
//   • Mutations call the API, then refresh the cache; every consumer re-renders.
//   • When the API is unreachable the app falls back to the sample dataset so
//     the UI remains explorable, and mutations surface a clear error.
// ===========================

"use client";

import { useSyncExternalStore } from 'react';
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
import {
  buildSeedInventory,
  buildSeedCustomers,
  buildSeedOrders,
  buildSeedLossLog,
} from './seed';
import { getStatusLabel, getStatusBadgeVariant } from './lib/status';


/** Result type for API operations - { ok: true, data: T } | { ok: false, error: string } */
export type Result<T> = { ok: true; data: T } | { ok: false; error: string };

/** Type guard for Result - check if result is a success */
export function isResultOk<T>(result: Result<T>): result is { ok: true; data: T } {
  return result.ok === true;
}

/** Create a success result */
export const resultOk = <T,>(data: T): Result<T> => ({ ok: true, data });

/** Create an error result */
export const resultErr = (error: string): Result<never> => ({ ok: false, error });

// ===========================
// Reactive core
// ===========================

/* eslint-disable @typescript/no-unsafe-assignment, @typescript/no-unsafe-member-access */
// Always talk to the same origin that served the page. The API route handlers
// live in this app, so an absolute cross-origin URL only adds CORS failure modes
// and breaks local previews.
const API_BASE = '';
const CACHE_KEY = 'jay-jalaram-cache-v1';
const FETCH_TIMEOUT_MS = 5000;

interface StoreState {
  inventory: InventoryItem[];
  customers: Customer[];
  orders: RentalOrder[];
  lossLog: LossLogEntry[];
}

const listeners = new Set<() => void>();
let storeVersion = 0;
let connection: 'connecting' | 'online' | 'offline' = 'connecting';

function seedState(): StoreState {
  const customers = buildSeedCustomers();
  const orders = buildSeedOrders();
  return {
    inventory: buildSeedInventory(orders),
    customers,
    orders,
    lossLog: buildSeedLossLog(orders),
  };
}

function emptyState(): StoreState {
  return {
    inventory: [],
    customers: [],
    orders: [],
    lossLog: [],
  };
}

function cachedState(): StoreState {
  if (typeof window === 'undefined' || !window.localStorage) {
    return emptyState();
  }
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StoreState;
      if (parsed && Array.isArray(parsed.inventory) && Array.isArray(parsed.orders)) {
        // Cast status to OrderStatus for cached orders
        const orders: RentalOrder[] = parsed.orders.map((o) => ({
          ...o,
          status: o.status as OrderStatus,
        }));
        return { ...parsed, orders };
      }
    }
  } catch {
    // ignore corrupted cache
  }
  return emptyState();
}

function castOrders(orders: any[]): RentalOrder[] {
  return orders.map((o) => ({
    ...o,
    status: o.status as OrderStatus,
  }));
}

let state: StoreState = cachedState();

function persistCache(): void {
  if (typeof window === 'undefined' || !window.localStorage) {
    return;
  }
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(state));
  } catch {
    // storage unavailable
  }
}

/** Update the cache and notify every subscriber (React re-renders consumers). */
export function commit(next?: StoreState): void {
  if (next) state = next;
  persistCache();
  storeVersion += 1;
  for (const listener of listeners) listener();
}

export function subscribeToStore(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getStoreVersion(): number {
  return storeVersion;
}

/** Subscribe to the store; components re-render on every mutation. */
export function useStoreVersion(): number {
  return useSyncExternalStore(subscribeToStore, getStoreVersion, getStoreVersion);
}

/** Run a selector against fresh store state on every render. */
export function useStoreData<T>(selector: () => T): T {
  useStoreVersion();
  return selector();
}

/** 'connecting' | 'online' | 'offline' — surfaces API connectivity in the UI. */
export function useConnectionStatus(): 'connecting' | 'online' | 'offline' {
  useStoreVersion();
  return connection;
}

/** Return the full store state (for debugging / components that need it). */
export function getState(): StoreState {
  return state;
}

// ===========================
// API plumbing
// ===========================

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const baseUrl = API_BASE || (typeof window !== 'undefined' ? '' : 'http://localhost:3001');
    const res = await fetch(`${baseUrl}/api${path}`, {
      ...options,
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json', ...(options?.headers ?? {}) },
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as { error?: string } | null;
      throw new Error(body?.error || `Request failed (${res.status})`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchAll(): Promise<StoreState | null> {
  try {
    const [inventoryRaw, customers, ordersRaw, lossLogRaw] = await Promise.all([
      apiFetch<any[]>('/inventory'),
      apiFetch<Customer[]>('/customers'),
      apiFetch<any[]>('/orders'),
      apiFetch<LossLogEntry[]>('/loss-log'),
    ]);
    // Cast status to OrderStatus since API returns string
    const orders: RentalOrder[] = ordersRaw.map((o) => ({
      ...o,
      status: o.status as OrderStatus,
    }));
    return { inventory: inventoryRaw, customers, orders, lossLog: lossLogRaw };
  } catch {
    return null;
  }
}

/** Called once on app start: try the API, else fall back offline. No auto-seeding. */
export async function init(): Promise<void> {
  const fresh = await fetchAll();
  if (fresh) {
    connection = 'online';
    commit(fresh);
    return;
  }
  connection = 'offline';
  commit();
}

/** Re-read everything from the API after a successful mutation. */
export async function refresh(): Promise<void> {
  const fresh = await fetchAll();
  if (fresh) {
    connection = 'online';
    commit(fresh);
  } else {
    connection = 'offline';
    commit();
  }
}

function requireOnline(): Result<never> | null {
  if (connection !== 'online') {
    return resultErr('Server unavailable — connect the API (npm run api) to make changes');
  }
  return null;
}

// ===========================
// Status helpers
// ===========================

export { getStatusLabel, getStatusBadgeVariant };

/** Stored status, with a derived OVERDUE when a live order has passed its return date. */
export function getEffectiveStatus(order: RentalOrder): OrderStatus {
  if (order.status === 'BOOKED' || order.status === 'OUT_FOR_DELIVERY') {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (new Date(order.returnDate) < today) return 'OVERDUE';
  }
  return order.status;
}

// ===========================
// Inventory
// ===========================

export function getInventory(): InventoryItem[] {
  return state.inventory;
}

export function getInventoryItem(id: string): InventoryItem | undefined {
  return state.inventory.find((i) => i.id === id);
}

export async function addInventory(input: {
  code: string;
  name: string;
  dishQty: number;
  bowlQty: number;
  combinedRatePerPc: number;
  dishMissingRate: number;
  bowlMissingRate: number;
}): Promise<Result<InventoryItem>> {
  const offline = requireOnline();
  if (offline) return offline;
  try {
    const item = await apiFetch<InventoryItem>('/inventory', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    await refresh();
    return resultOk(item);
  } catch (e) {
    return resultErr(e instanceof Error ? e.message : 'Could not add item');
  }
}

export async function updateInventory(
  id: string,
  patch: Partial<Pick<InventoryItem, 'code' | 'name' | 'dishQty' | 'bowlQty' | 'combinedRatePerPc' | 'dishMissingRate' | 'bowlMissingRate'>>,
): Promise<Result<InventoryItem>> {
  const offline = requireOnline();
  if (offline) return offline;
  try {
    const item = await apiFetch<InventoryItem>(`/inventory/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    await refresh();
    return resultOk(item);
  } catch (e) {
    return resultErr(e instanceof Error ? e.message : 'Could not update item');
  }
}

export async function deleteInventory(id: string): Promise<Result<void>> {
  const offline = requireOnline();
  if (offline) return offline;
  try {
    await apiFetch(`/inventory/${id}`, { method: 'DELETE' });
    await refresh();
    return resultOk(undefined);
  } catch (e) {
    return resultErr(e instanceof Error ? e.message : 'Could not delete item');
  }
}

// ===========================
// Customers
// ===========================

export function getCustomers(): Customer[] {
  return state.customers;
}

export function getCustomer(id: string): Customer | undefined {
  return state.customers.find((c) => c.id === id);
}

export async function addCustomer(input: {
  name: string;
  phone: string;
  address: string;
}): Promise<Result<Customer>> {
  const name = input.name.trim();
  const phone = input.phone.replace(/\D/g, '');
  if (!name) return resultErr('Customer name is required');
  if (phone.length !== 10 || !/^\d{10}$/.test(phone)) return resultErr('Enter a valid 10-digit mobile number');
  const offline = requireOnline();
  if (offline) return offline;
  try {
    const customer = await apiFetch<Customer>('/customers', {
      method: 'POST',
      body: JSON.stringify({ name, phone, address: input.address.trim() }),
    });
    await refresh();
    return resultOk(customer);
  } catch (e) {
    return resultErr(e instanceof Error ? e.message : 'Could not add customer');
  }
}

export async function updateCustomer(
  id: string,
  patch: Partial<Pick<Customer, 'name' | 'phone' | 'address'>>,
): Promise<Result<Customer>> {
  const offline = requireOnline();
  if (offline) return offline;
  try {
    const customer = await apiFetch<Customer>(`/customers/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    await refresh();
    return resultOk(customer);
  } catch (e) {
    return resultErr(e instanceof Error ? e.message : 'Could not update customer');
  }
}

export async function deleteCustomer(id: string): Promise<Result<void>> {
  const offline = requireOnline();
  if (offline) return offline;
  try {
    await apiFetch(`/customers/${id}`, { method: 'DELETE' });
    await refresh();
    return resultOk(undefined);
  } catch (e) {
    return resultErr(e instanceof Error ? e.message : 'Could not delete customer');
  }
}

// ===========================
// Orders
// ===========================

export function getOrders(): RentalOrder[] {
  return state.orders;
}

export function getOrder(id: string): RentalOrder | undefined {
  return state.orders.find((o) => o.id === id);
}

export async function createOrder(input: {
  orderNo?: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  orderDate: string;
  returnDate: string;
  items: Array<{ inventoryId: string; rentedDishQty: number; rentedBowlQty: number }>;
  advancePaid: number;
}): Promise<Result<RentalOrder>> {
  if (input.items.length === 0) return resultErr('Add at least one item to the order');
  const orderNo = input.orderNo?.trim().toUpperCase();
  if (orderNo && !/^ORD-\d{3,}$/.test(orderNo)) return resultErr('Order number must look like ORD-1029');
  const offline = requireOnline();
  if (offline) return offline;
  try {
    const order = await apiFetch<RentalOrder>('/orders', {
      method: 'POST',
      body: JSON.stringify({ ...input, orderNo: orderNo || undefined }),
    });
    await refresh();
    return resultOk(order);
  } catch (e) {
    return resultErr(e instanceof Error ? e.message : 'Could not create order');
  }
}

/** Booked → Dispatched / Out → Return Inspection */
export async function advanceOrderStatus(id: string): Promise<Result<RentalOrder>> {
  const order = getOrder(id);
  if (!order) return resultErr('Order not found');
  const next: Partial<Record<OrderStatus, OrderStatus>> = {
    BOOKED: 'OUT_FOR_DELIVERY',
    OUT_FOR_DELIVERY: 'RETURN_INSPECTION',
    OVERDUE: 'RETURN_INSPECTION',
  };
  const target = next[order.status];
  if (!target) return resultErr('This order cannot move forward from its current status');
  const offline = requireOnline();
  if (offline) return offline;
  try {
    await apiFetch(`/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: target }),
    });
    await refresh();
    return resultOk(getOrder(id)!);
  } catch (e) {
    return resultErr(e instanceof Error ? e.message : 'Could not update order status');
  }
}

/** Confirm the return inspection: restock good pcs, charge missing pcs, log losses. */
export async function confirmReturn(
  id: string,
  returnDetails: Array<{ inventoryId: string; returnedGoodDishQty: number; returnedGoodBowlQty: number }>,
): Promise<Result<RentalOrder>> {
  const offline = requireOnline();
  if (offline) return offline;
  try {
    const order = await apiFetch<RentalOrder>(`/orders/${id}/return`, {
      method: 'POST',
      body: JSON.stringify({ returnDetails }),
    });
    await refresh();
    return resultOk(order);
  } catch (e) {
    return resultErr(e instanceof Error ? e.message : 'Could not confirm return');
  }
}

/** Collect the remaining balance and settle the order. */
export async function settleOrder(id: string): Promise<Result<RentalOrder>> {
  const offline = requireOnline();
  if (offline) return offline;
  try {
    const order = await apiFetch<RentalOrder>(`/orders/${id}/settle`, { method: 'POST' });
    await refresh();
    return resultOk(order);
  } catch (e) {
    return resultErr(e instanceof Error ? e.message : 'Could not settle order');
  }
}

// ===========================
// Computed views (client-side, single source of truth for the UI)
// ===========================

export function getCustomerSummaries(): CustomerSummary[] {
  return state.customers.map((customer) => {
    const orders = state.orders.filter((o) => o.customerId === customer.id);
    const latest = [...orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
    return {
      id: customer.id,
      name: customer.name,
      phone: customer.phone,
      address: customer.address,
      totalOrders: orders.length,
      totalBusinessValue: orders.reduce((sum, o) => sum + o.grandTotal, 0),
      pendingDues: orders
        .filter((o) => getEffectiveStatus(o) !== 'SETTLED')
        .reduce((sum, o) => sum + o.balanceDue, 0),
      latestOrderDate: latest?.orderDate || null,
      createdAt: customer.createdAt,
      updatedAt: customer.updatedAt,
    };
  });
}

export function getInventorySummaries(): InventorySummary[] {
  return state.inventory.map((item) => {
    // Calculate out on rent by checking orders that have this inventory item
    let outOnRentDish = 0;
    let outOnRentBowl = 0;
    for (const order of state.orders) {
      if (!['BOOKED', 'OUT_FOR_DELIVERY', 'RETURN_INSPECTION', 'OVERDUE'].includes(order.status)) continue;
      for (const orderItem of order.items) {
        if (orderItem.inventoryId === item.id) {
          outOnRentDish += orderItem.rentedDishQty;
          outOnRentBowl += orderItem.rentedBowlQty;
        }
      }
    }
    const totalDishQty = item.dishQty + outOnRentDish;
    const totalBowlQty = item.bowlQty + outOnRentBowl;
    return {
      id: item.id,
      code: item.code,
      name: item.name,
      totalDishQty,
      totalBowlQty,
      dishOutOnRent: outOnRentDish,
      bowlOutOnRent: outOnRentBowl,
      dishQty: item.dishQty,
      bowlQty: item.bowlQty,
      combinedRatePerPc: item.combinedRatePerPc,
      dishMissingRate: item.dishMissingRate,
      bowlMissingRate: item.bowlMissingRate,
      lowStock: item.dishQty < Math.max(20, item.dishQty * 0.2) || item.bowlQty < Math.max(20, item.bowlQty * 0.2),
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    };
  });
}

export function getOrderListViewItems(): OrderListViewItem[] {
  return state.orders
    .map((order) => ({
      id: order.id,
      orderNo: order.orderNo,
      customerId: order.customerId,
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      customerAddress: order.customerAddress,
      orderDate: order.orderDate,
      returnDate: order.returnDate,
      durationDays: order.durationDays,
      itemsSummary: order.items.map((i) => `${i.inventoryCode} × (${i.rentedDishQty}D+${i.rentedBowlQty}B)`).join(', '),
      baseTotal: order.baseRentalTotal,
      missingDamageExtra: order.missingDamageTotal,
      grandTotal: order.grandTotal,
      balanceDue: order.balanceDue,
      status: getEffectiveStatus(order),
      statusLabel: getStatusLabel(getEffectiveStatus(order)),
      createdAt: order.createdAt,
    }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function getDashboardKPIs(): DashboardKPIs {
  let itemsOut = 0;
  let itemsAvailable = 0;
  let lowStockCount = 0;
  for (const inv of state.inventory) {
    const outDish = inv.dishQty - inv.dishQty;
    const outBowl = inv.bowlQty - inv.bowlQty;
    itemsOut += outDish + outBowl;
    itemsAvailable += inv.dishQty + inv.bowlQty;
    if (inv.dishQty < Math.max(20, inv.dishQty * 0.2) || inv.bowlQty < Math.max(20, inv.bowlQty * 0.2)) lowStockCount += 1;
  }
  return {
    totalRevenue: state.orders.reduce((sum, o) => sum + o.grandTotal, 0),
    activeOrdersOut: state.orders.filter((o) =>
      ['BOOKED', 'OUT_FOR_DELIVERY'].includes(o.status),
    ).length,
    pendingBalanceDues: state.orders
      .filter((o) => o.status !== 'SETTLED')
      .reduce((sum, o) => sum + o.balanceDue, 0),
    itemsOut,
    itemsAvailable,
    lowStockCount,
  };
}

export function getTopRentedItems(): TopRentedItem[] {
  const counts: Record<string, { count: number; name: string; code: string }> = {};
  for (const order of state.orders) {
    for (const item of order.items) {
      if (!counts[item.inventoryCode]) {
        counts[item.inventoryCode] = { count: 0, name: item.inventoryName, code: item.inventoryCode };
      }
      counts[item.inventoryCode].count += item.rentedDishQty + item.rentedBowlQty;
    }
  }
  const items = Object.values(counts).sort((a, b) => b.count - a.count).slice(0, 6);
  const maxCount = items[0]?.count ?? 1;
  return items.map((i) => ({
    code: i.code,
    name: i.name,
    timesRented: i.count,
    percentage: (i.count / maxCount) * 100,
  }));
}

/** Base rental revenue vs missing/damage recovery for the last 6 months. */
export function getMonthlyRevenue(): MonthlyRevenue[] {
  const months: MonthlyRevenue[] = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const anchor = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const monthOrders = state.orders.filter((o) => {
      const d = new Date(o.createdAt);
      return d.getFullYear() === anchor.getFullYear() && d.getMonth() === anchor.getMonth();
    });
    months.push({
      month: anchor.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }),
      baseRental: monthOrders.reduce((sum, o) => sum + o.baseRentalTotal, 0),
      missingDamage: monthOrders.reduce((sum, o) => sum + o.missingDamageTotal, 0),
      total: monthOrders.reduce((sum, o) => sum + o.grandTotal, 0),
      orderCount: monthOrders.length,
    });
  }
  return months;
}

export function getLossLog(): LossLogEntry[] {
  return [...state.lossLog].sort((a, b) => b.recordedAt.localeCompare(a.recordedAt));
}

export function getCustomerOrders(customerId: string): RentalOrder[] {
  return state.orders
    .filter((o) => o.customerId === customerId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

// ===========================
// Reset
// ===========================

/**
 * Online: re-read the database (changes live there).
 * Offline: restore the local sample dataset.
 */
export async function resetState(): Promise<void> {
  if (connection === 'online') {
    await refresh();
    return;
  }
  state = seedState();
  commit();
}