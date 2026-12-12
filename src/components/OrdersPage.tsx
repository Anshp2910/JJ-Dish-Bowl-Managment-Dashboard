// ===========================
// Orders — full order list with search, status filters and actions
// ===========================

"use client";

import { useMemo, useState } from 'react';
import { Package, Search, ShoppingBag } from 'lucide-react';
import { formatCurrency, formatDate, formatPhone } from '../lib/utils';
import { useStoreData, getOrderListViewItems } from '../store';
import StatusBadge from './ui/StatusBadge';
import type { OrderStatus } from '../types';

interface OrdersPageProps {
  onTrackOrder: (orderId: string) => void;
  onViewBill: (orderId: string) => void;
}

type FilterKey = 'ALL' | 'OUT' | 'INSPECTION' | 'UNPAID' | 'SETTLED' | 'OVERDUE';

const FILTERS: Array<{ key: FilterKey; label: string; match: (s: OrderStatus) => boolean }> = [
  { key: 'ALL', label: 'All', match: () => true },
  { key: 'OUT', label: 'Out', match: (s) => s === 'BOOKED' || s === 'OUT_FOR_DELIVERY' },
  { key: 'OVERDUE', label: 'Overdue', match: (s) => s === 'OVERDUE' },
  { key: 'INSPECTION', label: 'Return Inspection', match: (s) => s === 'RETURN_INSPECTION' },
  { key: 'UNPAID', label: 'Returned (Unpaid)', match: (s) => s === 'RETURNED_UNPAID' },
  { key: 'SETTLED', label: 'Settled', match: (s) => s === 'SETTLED' },
];

export default function OrdersPage({ onTrackOrder, onViewBill }: OrdersPageProps) {
  const orderList = useStoreData(getOrderListViewItems);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterKey>('ALL');

  const counts = useMemo(() => {
    const map: Record<FilterKey, number> = { ALL: 0, OUT: 0, INSPECTION: 0, UNPAID: 0, SETTLED: 0, OVERDUE: 0 };
    for (const order of orderList) {
      map.ALL += 1;
      for (const f of FILTERS) {
        if (f.key !== 'ALL' && f.match(order.status)) map[f.key] += 1;
      }
    }
    return map;
  }, [orderList]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const predicate = FILTERS.find((f) => f.key === filter)!.match;
    return orderList.filter((order) => {
      if (!predicate(order.status)) return false;
      if (!q) return true;
      return (
        order.orderNo.toLowerCase().includes(q) ||
        order.customerName.toLowerCase().includes(q) ||
        order.customerPhone.includes(q)
      );
    });
  }, [orderList, search, filter]);

  return (
    <div className="workspace-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Order Tracking</h1>
          <p className="page-subtitle">
            {orderList.length} total orders · track dispatches, inspect returns, settle balances
          </p>
        </div>
      </div>

      <div className="search-bar mb-4">
        <Search size={16} className="search-icon" />
        <input
          type="text"
          className="search-input"
          placeholder="Search by order no, customer name or phone..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search orders"
        />
      </div>

      <div className="filter-chips mb-4" role="group" aria-label="Filter orders by status">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            className={`chip ${filter === f.key ? 'active' : ''}`}
            onClick={() => setFilter(f.key)}
          >
            {f.label}
            <span className="chip-count tabular-nums">{counts[f.key]}</span>
          </button>
        ))}
      </div>

      <div className="card">
        {filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">
              {orderList.length === 0 ? <ShoppingBag size={48} /> : <Package size={48} />}
            </div>
            <h3 className="empty-state-title">
              {orderList.length === 0 ? 'No orders yet' : 'No matching orders'}
            </h3>
            <p className="empty-state-text">
              {orderList.length === 0
                ? 'Create your first rental order from the New Order button in the header.'
                : 'Try a different search term or status filter.'}
            </p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Order No</th>
                  <th>Customer</th>
                  <th>Period</th>
                  <th>Items</th>
                  <th className="text-right">Base Total</th>
                  <th className="text-right">Missing/Dmg</th>
                  <th className="text-right">Grand Total</th>
                  <th className="text-right">Balance</th>
                  <th>Status</th>
                  <th className="text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <span className="inventory-item-code">{order.orderNo}</span>
                    </td>
                    <td style={{ minWidth: 180 }}>
                      <div className="customer-name-cell">
                        <div className="customer-avatar" aria-hidden="true">
                          {order.customerName.charAt(0)}
                        </div>
                        <div className="customer-info">
                          <div className="customer-name">{order.customerName}</div>
                          <a href={`tel:${order.customerPhone}`} className="customer-phone-link">
                            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                            </svg>
                            {formatPhone(order.customerPhone)}
                          </a>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="table-period">
                        <div className="period-dates">
                          <span className="tabular-nums">{formatDate(order.orderDate)}</span>
                          <span className="period-separator">→</span>
                          <span className="tabular-nums">{formatDate(order.returnDate)}</span>
                        </div>
                        <span className="period-duration">{order.durationDays} days</span>
                      </div>
                    </td>
                    <td className="items-summary" title={order.itemsSummary}>
                      {order.itemsSummary}
                    </td>
                    <td className="base-total-cell text-right">{formatCurrency(order.baseTotal)}</td>
                    <td className="missing-damage-cell text-right">
                      {order.missingDamageExtra > 0 ? (
                        <span className="missing-damage-amount">+{formatCurrency(order.missingDamageExtra)}</span>
                      ) : (
                        <span className="missing-damage-none">—</span>
                      )}
                    </td>
                    <td className="grand-total-cell text-right">{formatCurrency(order.grandTotal)}</td>
                    <td>
                      <div className="balance-cell text-right">
                        {order.status === 'SETTLED' ? (
                          <>
                            <span className="balance-amount settled">Settled</span>
                            <span className="balance-label settled">Fully Paid</span>
                          </>
                        ) : order.balanceDue > 0 ? (
                          <>
                            <span className="balance-amount due">{formatCurrency(order.balanceDue)}</span>
                            <span className="balance-label due">Balance Due</span>
                          </>
                        ) : (
                          <>
                            <span className="balance-amount settled">—</span>
                            <span className="balance-label settled">No Balance</span>
                          </>
                        )}
                      </div>
                    </td>
                    <td className="text-center">
                      <StatusBadge status={order.status} pulse={order.status === 'OUT_FOR_DELIVERY'} />
                    </td>
                    <td className="text-center">
                      <div className="table-actions">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => onTrackOrder(order.id)}
                        >
                          Track / Return
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => onViewBill(order.id)}
                        >
                          View Bill
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}