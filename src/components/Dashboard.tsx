// ===========================
// Executive Dashboard — KPIs, analytics, live active orders
// ===========================

"use client";

import { useMemo } from 'react';
import {
  TrendingUp,
  Package,
  AlertCircle,
  ArrowUpRight,
  ArrowDownRight,
  ChevronRight,
  Utensils,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatCurrency, formatDate } from '../lib/utils';
import {
  useStoreData,
  getDashboardKPIs,
  getOrderListViewItems,
  getTopRentedItems,
  getMonthlyRevenue,
} from '../store';
import StatusBadge from './ui/StatusBadge';

interface DashboardProps {
  onTrackOrder: (orderId: string) => void;
  onViewBill: (orderId: string) => void;
}

// Pure date formatter - no side effects
function formatToday(): string {
  const now = new Date();
  return now.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

export default function Dashboard({ onTrackOrder, onViewBill }: DashboardProps) {
  const kpiData = useStoreData(getDashboardKPIs);
  const orderList = useStoreData(getOrderListViewItems);
  const topRented = useStoreData(getTopRentedItems);
  const monthlyRevenue = useStoreData(getMonthlyRevenue);

  // Ongoing + recently returned (not settled); newest first
  const liveOrders = useMemo(
    () => orderList.filter((o) => o.status !== 'SETTLED').slice(0, 8),
    [orderList],
  );

  const revenueData = useMemo(
    () =>
      monthlyRevenue.map((m) => ({
        month: m.month,
        BaseRentals: m.baseRental,
        MissingDamage: m.missingDamage,
        orders: m.orderCount,
      })),
    [monthlyRevenue],
  );
  const revenueTotal = monthlyRevenue.reduce((sum, m) => sum + m.total, 0);

  const outPct =
    kpiData.itemsOut + kpiData.itemsAvailable > 0
      ? (kpiData.itemsOut / (kpiData.itemsOut + kpiData.itemsAvailable)) * 100
      : 0;

  const todayStr = useMemo(() => formatToday(), []);

  return (
    <div className="workspace-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Executive Dashboard</h1>
          <p className="page-subtitle">
            Jay Jalaram Rentals — dish &amp; bowl inventory overview {' · '}
            {todayStr}
          </p>
        </div>
      </div>

      {/* KPI cards */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Total Revenue</div>
          <div className="kpi-value tabular-nums">{formatCurrency(kpiData.totalRevenue)}</div>
          <div className="kpi-trend positive">
            <ArrowUpRight size={14} />
            Base rentals + missing/damage recovery
          </div>
          <div className="kpi-icon terracotta">
            <TrendingUp size={18} />
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Active Orders Out</div>
          <div className="kpi-value tabular-nums">{kpiData.activeOrdersOut}</div>
          <div className="kpi-trend">
            <Package size={14} />
            Currently with customers
          </div>
          <div className="kpi-icon peacock">
            <ArrowUpRight size={18} />
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Pending Balance Dues</div>
          <div className="kpi-value tabular-nums">{formatCurrency(kpiData.pendingBalanceDues)}</div>
          <div className="kpi-trend negative">
            <AlertCircle size={14} />
            Awaiting settlement
          </div>
          <div className="kpi-icon gold">
            <ArrowDownRight size={18} />
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Dishes Out vs. Available</div>
          <div className="kpi-value tabular-nums" style={{ fontSize: 26 }}>
            {kpiData.itemsOut} / {kpiData.itemsAvailable}
          </div>
          <div className="kpi-ratio-bar" aria-hidden="true">
            <div className="kpi-ratio-fill" style={{ width: `${outPct}%` }} />
          </div>
          <div className="kpi-trend">
            <Utensils size={14} />
            {kpiData.lowStockCount > 0 ? (
              <span style={{ color: 'var(--badge-kumkum)' }}>
                {kpiData.lowStockCount} low-stock alert{kpiData.lowStockCount > 1 ? 's' : ''}
              </span>
            ) : (
              <span>All stock levels healthy</span>
            )}
          </div>
          <div className="kpi-icon peacock">
            <Utensils size={18} />
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Bowls Out vs. Available</div>
          <div className="kpi-value tabular-nums" style={{ fontSize: 26 }}>
            {kpiData.itemsOut} / {kpiData.itemsAvailable}
          </div>
          <div className="kpi-ratio-bar" aria-hidden="true">
            <div className="kpi-ratio-fill" style={{ width: `${outPct}%` }} />
          </div>
          <div className="kpi-trend">
            <Utensils size={14} />
            {kpiData.lowStockCount > 0 ? (
              <span style={{ color: 'var(--badge-kumkum)' }}>
                {kpiData.lowStockCount} low-stock alert{kpiData.lowStockCount > 1 ? 's' : ''}
              </span>
            ) : (
              <span>All stock levels healthy</span>
            )}
          </div>
          <div className="kpi-icon peacock">
            <Utensils size={18} />
          </div>
        </div>
      </div>

      {/* Analytics */}
      <section aria-labelledby="analytics-heading" className="dashboard-section">
        <h2 id="analytics-heading" className="section-title">Analytics</h2>
        <div className="charts-grid">
          <div className="chart-card">
            <div className="chart-card-header">
              <h3 className="chart-card-title">Revenue & Orders Trend</h3>
              <div className="chart-legend">
                <div className="chart-legend-item">
                  <div className="chart-legend-dot" style={{ background: '#C2410C' }} />
                  Base Rentals
                </div>
                <div className="chart-legend-item">
                  <div className="chart-legend-dot" style={{ background: '#D97706' }} />
                  Missing/Damage Recovery
                </div>
              </div>
            </div>
            {revenueTotal === 0 ? (
              <div className="empty-state" style={{ padding: 24 }}>
                <p className="empty-state-text">No revenue recorded yet — create an order to start the trend.</p>
              </div>
            ) : (
              <div className="chart-container">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={revenueData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorBase" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#C2410C" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#C2410C" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="colorRecovery" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#D97706" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#D97706" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" vertical={false} />
                    <XAxis
                      dataKey="month"
                      tick={{ fontSize: 11, fill: '#57534E' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#57534E' }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v: number) => (v === 0 ? '₹0' : `₹${Math.round(v / 1000)}k`)}
                    />
                    <Tooltip
                      contentStyle={{
                        background: '#FFFFFF',
                        border: '1px solid #E7E5E4',
                        borderRadius: 8,
                        boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                      }}
                      labelStyle={{ color: '#1C1917', fontWeight: 600 }}
                    />
                    <Area
                      type="monotone"
                      dataKey="BaseRentals"
                      stroke="#C2410C"
                      fillOpacity={1}
                      fill="url(#colorBase)"
                      strokeWidth={2}
                    />
                    <Area
                      type="monotone"
                      dataKey="MissingDamage"
                      stroke="#D97706"
                      fillOpacity={1}
                      fill="url(#colorRecovery)"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="chart-card">
            <div className="chart-card-header">
              <h3 className="chart-card-title">Top Rented Dishes & Bowls</h3>
            </div>
            {topRented.length === 0 ? (
              <div className="empty-state" style={{ padding: 24 }}>
                <p className="empty-state-text">Nothing rented yet.</p>
              </div>
            ) : (
              <div className="top-rented-list">
                {topRented.map((item, idx) => {
                  const barColor = idx === 1 ? 'peacock' : idx === 2 ? 'gold' : '';
                  return (
                    <div key={item.code} className="top-rented-item">
                      <div className="top-rented-header">
                        <span className="top-rented-name">
                          <span className="inventory-item-code" style={{ marginRight: 6 }}>{item.code}</span>
                          {item.name}
                        </span>
                        <span className="top-rented-count">{item.timesRented} pcs</span>
                      </div>
                      <div className="top-rented-bar">
                        <div
                          className={`top-rented-bar-fill ${barColor}`}
                          style={{ width: `${item.percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Live active orders */}
      <div style={{ marginTop: '24px' }}>
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Live Active Orders</h2>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => { window.location.hash = '#/orders'; }}
            >
              View all orders
              <ChevronRight size={14} />
            </button>
          </div>
          <div className="table-container" style={{ border: 'none', boxShadow: 'none' }}>
            {liveOrders.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">
                  <Package size={48} />
                </div>
                <h3 className="empty-state-title">No active orders</h3>
                <p className="empty-state-text">
                  Every rental has been returned and settled. Create a new order to see it here.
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
                      <th className="text-right">Grand Total</th>
                      <th>Status</th>
                      <th className="text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {liveOrders.map((order) => (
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
                          <span className="items-summary" title={order.itemsSummary}>
                            {order.itemsSummary}
                          </span>
                        </td>
                        <td className="text-right tabular-nums font-semibold">
                          {formatCurrency(order.grandTotal)}
                        </td>
                        <td>
                          <StatusBadge
                            status={order.status}
                            pulse={order.status === 'OUT_FOR_DELIVERY'}
                          />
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
      </div>
    </div>
  );
}