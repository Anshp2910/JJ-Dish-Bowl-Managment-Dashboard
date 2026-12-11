// ===========================
// Orders — full order list with search, status filters and actions
// ===========================

import { useMemo, useState } from 'react';
import { useDebounce } from '../hooks/useDebounce';
import { Package, Search, ShoppingBag } from 'lucide-react';
import { formatCurrency, formatDate } from '../lib/utils';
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
  const debouncedSearch = useDebounce(search, 300);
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
    const q = debouncedSearch.trim().toLowerCase();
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
  }, [orderList, debouncedSearch, filter]);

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
                  <th>Items Summary</th>
                  <th className="text-right">Base Total</th>
                  <th className="text-right">Missing/Damage</th>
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
                        <div>
                          <div style={{ fontWeight: 500, fontSize: 13 }}>{order.customerName}</div>
                          <a href={`tel:${order.customerPhone}`} className="customer-phone-link" style={{ fontSize: 12 }}>
                            {order.customerPhone}
                          </a>
                        </div>
                      </div>
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <span className="tabular-nums">{formatDate(order.orderDate)}</span>
                      <span style={{ color: 'var(--text-secondary)', margin: '0 4px' }}>→</span>
                      <span className="tabular-nums">{formatDate(order.returnDate)}</span>
                      <br />
                      <span className="text-caption" style={{ fontSize: 10 }}>{order.durationDays} days</span>
                    </td>
                    <td style={{ fontSize: 12, color: 'var(--text-secondary)' }} className="tabular-nums">
                      {order.itemsSummary}
                    </td>
                    <td className="text-right tabular-nums">{formatCurrency(order.baseTotal)}</td>
                    <td className="text-right tabular-nums">
                      {order.missingDamageExtra > 0 ? (
                        <span style={{ color: 'var(--badge-kumkum)', fontWeight: 600 }}>
                          +{formatCurrency(order.missingDamageExtra)}
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="text-right tabular-nums font-semibold">
                      {formatCurrency(order.grandTotal)}
                    </td>
                    <td className="text-right tabular-nums">
                      {order.status === 'SETTLED' ? (
                        <span style={{ color: 'var(--badge-peacock)' }}>Settled</span>
                      ) : order.balanceDue > 0 ? (
                        <span style={{ color: 'var(--badge-kumkum)', fontWeight: 600 }}>
                          {formatCurrency(order.balanceDue)}
                        </span>
                      ) : (
                        <span style={{ color: 'var(--badge-peacock)' }}>—</span>
                      )}
                    </td>
                    <td>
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