import { useMemo, useState } from 'react';

const todayLabel = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });
import { TrendingUp, Package, AlertCircle, ArrowUpRight, ArrowDownRight, Calendar } from 'lucide-react';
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
import type { DashboardKPIs, OrderListViewItem, TopRentedItem, MonthlyRevenue } from '../types';
import { getStatusBadgeVariant } from '../store';
import OrderTrackingModal from './orders/OrderTrackingModal';
import NewOrderModal from './orders/NewOrderModal';

interface DashboardProps {
  kpiData: DashboardKPIs | undefined;
  orderList: OrderListViewItem[] | undefined;
  topRented: TopRentedItem[] | undefined;
  monthlyRevenue: MonthlyRevenue[] | undefined;
}

export default function Dashboard({ kpiData, orderList, topRented, monthlyRevenue }: DashboardProps) {
  const [trackingModalOrder, setTrackingModalOrder] = useState<OrderListViewItem | null>(null);
  const [newOrderModal, setNewOrderModal] = useState(false);

  const revenueData = useMemo(() => {
    if (!monthlyRevenue) return [];
    return monthlyRevenue.map((m) => ({
      month: m.month,
      BaseRentals: m.baseRental,
      MissingDamage: m.missingDamage,
    }));
  }, [monthlyRevenue]);

  const handleTrackOrder = (order: OrderListViewItem) => {
    setTrackingModalOrder(order);
  };

  const handleViewBill = (order: OrderListViewItem) => {
    setTrackingModalOrder(order);
  };

  return (
    <div className="workspace-content">
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Executive Dashboard</h1>
          <p className="page-subtitle">
            Jay Jalaram Rentals — Dish & Bowl Inventory Overview
            {todayLabel}
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Total Revenue</div>
          <div className="kpi-value tabular-nums">{kpiData ? formatCurrency(kpiData.totalRevenue) : '—'}</div>
          <div className="kpi-trend positive">
            <ArrowUpRight size={14} />
            Across all settled & active orders
          </div>
          <div className="kpi-icon terracotta">
            <TrendingUp size={18} />
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Active Orders Out</div>
          <div className="kpi-value tabular-nums">{kpiData ? kpiData.activeOrdersOut : '—'}</div>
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
          <div className="kpi-value tabular-nums">{kpiData ? formatCurrency(kpiData.pendingBalanceDues) : '—'}</div>
          <div className="kpi-trend negative">
            <AlertCircle size={14} />
            Awaiting settlement
          </div>
          <div className="kpi-icon gold">
            <ArrowDownRight size={18} />
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Items Out vs Available</div>
          <div className="kpi-value tabular-nums" style={{ fontSize: 26 }}>
            {kpiData ? `${kpiData.itemsOut} / ${kpiData.itemsAvailable}` : '—'}
            {kpiData && kpiData.lowStockCount > 0 && (
              <span style={{ color: 'var(--badge-kumkum)' }}>
                · {kpiData.lowStockCount} low-stock alerts
              </span>
            )}
          </div>
          <div className="kpi-trend">
            <Package size={14} />
            {kpiData && kpiData.lowStockCount > 0 && (
              <span style={{ color: 'var(--badge-kumkum)' }}>
                · {kpiData.lowStockCount} low-stock alerts
              </span>
            )}
          </div>
          <div className="kpi-icon peacock">
            <Package size={18} />
          </div>
        </div>
      </div>

      {/* Charts Section */}
      <div className="charts-grid">
        {/* Revenue & Orders Trend */}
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
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#57534E' }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#57534E' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) => `₹${v / 1000}k`}
                />
                <Tooltip
                  formatter={(value) => [formatCurrency(Number(value)), '']}
                  contentStyle={{ background: '#FFFFFF', border: '1px solid #E7E5E4', borderRadius: 8, boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}
                  labelStyle={{ color: '#1C1917', fontWeight: 600 }}
                />
                <Area type="monotone" dataKey="BaseRentals" stroke="#C2410C" fillOpacity={1} fill="url(#colorBase)" strokeWidth={2} />
                <Area type="monotone" dataKey="MissingDamage" stroke="#D97706" fillOpacity={1} fill="url(#colorRecovery)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Rented Dishes & Bowls */}
        <div className="chart-card">
          <div className="chart-card-header">
            <h3 className="chart-card-title">Top Rented Dishes & Bowls</h3>
          </div>
          <div className="top-rented-list">
            {topRented && topRented.map((item, idx) => {
              const barColor =
                idx === 0 ? '' :
                idx === 1 ? 'peacock' :
                idx === 2 ? 'gold' : '';
              return (
                <div key={item.code} className="top-rented-item">
                  <div className="top-rented-header">
                    <span className="top-rented-name">{item.name}</span>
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
        </div>
      </div>

      {/* Live Active Orders Table */}
      <div style={{ marginTop: '24px' }}>
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Live Active Orders</h2>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button className="btn btn-primary btn-sm" onClick={() => setNewOrderModal(true)}>
                <Calendar size={14} />
                + New Order
              </button>
            </div>
          </div>
          <div className="table-container" style={{ border: 'none', boxShadow: 'none' }}>
            {!orderList || orderList.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">
                  <Package size={48} />
                </div>
                <h3 className="empty-state-title">No active orders</h3>
                <p className="empty-state-text">
                  Create your first rental order to see it here.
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
                      <th>Status</th>
                      <th className="text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orderList && orderList.map((order) => {
                      const badgeVariant = getStatusBadgeVariant(order.status);
                      return (
                        <tr key={order.id}>
                          <td>
                            <span className="inventory-item-code">{order.orderNo}</span>
                          </td>
                          <td style={{ minWidth: 180 }}>
                            <div className="customer-name-cell">
                              <div className="customer-avatar">
                                {order.customerName.charAt(0)}
                              </div>
                              <div>
                                <div style={{ fontWeight: 500, fontSize: 13 }}>{order.customerName}</div>
                                <a
                                  href={`tel:${order.customerPhone}`}
                                  className="customer-phone-link"
                                  style={{ fontSize: 12 }}
                                >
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
                          <td className="text-right tabular-nums">
                            {formatCurrency(order.baseTotal)}
                          </td>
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
                          <td>
                            <span className={`badge badge-${badgeVariant}`}>
                              <span className={`badge-dot ${order.status === 'OUT_FOR_DELIVERY' ? 'pulse' : ''}`} />
                              {order.statusLabel}
                            </span>
                          </td>
                          <td className="text-center">
                            <div style={{ display: 'flex', gap: '4px', justifyContent: 'center' }}>
                              <button
                                className="btn btn-secondary btn-sm"
                                onClick={() => handleTrackOrder(order)}
                              >
                                Track / Return
                              </button>
                              <button
                                className="btn btn-ghost btn-sm"
                                onClick={() => handleViewBill(order)}
                              >
                                View Bill
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Order Tracking Modal */}
      {trackingModalOrder && (
        <OrderTrackingModal
          order={trackingModalOrder}
          onClose={() => setTrackingModalOrder(null)}
        />
      )}

      {/* New Order Modal */}
      {newOrderModal && (
        <NewOrderModal
          onClose={() => setNewOrderModal(false)}
        />
      )}
    </div>
  );
}
