// ===========================
// Executive Dashboard — KPIs, analytics, live active orders
// ===========================

"use client";

import { useMemo } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Boxes,
  ChevronRight,
  ClipboardList,
  IndianRupee,
  Package,
  Soup,
  Utensils,
  Wallet,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { OrderStatus } from '../types';
import { formatCurrency, formatDate } from '../lib/utils';
import { STATUS_LABELS } from '../lib/status';
import {
  useStoreData,
  getDashboardKPIs,
  getInventorySummaries,
  getOrderListViewItems,
  getTopRentedItems,
  getMonthlyRevenue,
} from '../store';
import StatusBadge from './ui/StatusBadge';

interface DashboardProps {
  onTrackOrder: (orderId: string) => void;
  onViewBill: (orderId: string) => void;
  onNewOrder: () => void;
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

/** Axis-friendly compact INR label. */
function compactCurrency(value: number): string {
  if (!value) return '₹0';
  if (value >= 10000000) return `₹${(value / 10000000).toFixed(1)}Cr`;
  if (value >= 100000) return `₹${(value / 100000).toFixed(1)}L`;
  if (value >= 1000) return `₹${Math.round(value / 1000)}k`;
  return `₹${value}`;
}

const STATUS_ORDER: OrderStatus[] = [
  'BOOKED',
  'OUT_FOR_DELIVERY',
  'RETURN_INSPECTION',
  'RETURNED_UNPAID',
  'OVERDUE',
  'SETTLED',
];

const STATUS_COLORS: Record<OrderStatus, string> = {
  BOOKED: '#f59e0b',
  OUT_FOR_DELIVERY: '#c2410c',
  RETURN_INSPECTION: '#f97316',
  RETURNED_UNPAID: '#b91c1c',
  OVERDUE: '#7f1d1d',
  SETTLED: '#0f766e',
};

interface TooltipRow {
  dataKey?: string | number;
  value?: number | string;
}

function RevenueTooltip({
  active,
  label,
  payload,
}: {
  active?: boolean;
  label?: string;
  payload?: TooltipRow[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const base = Number(payload.find((row) => row.dataKey === 'BaseRentals')?.value ?? 0);
  const recovery = Number(payload.find((row) => row.dataKey === 'MissingDamage')?.value ?? 0);

  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip-label">{label}</div>
      <div className="chart-tooltip-row">
        <span className="chart-tooltip-swatch" style={{ background: '#c2410c' }} />
        Base rentals
        <strong>{formatCurrency(base)}</strong>
      </div>
      <div className="chart-tooltip-row">
        <span className="chart-tooltip-swatch" style={{ background: '#d97706' }} />
        Missing / damage
        <strong>{formatCurrency(recovery)}</strong>
      </div>
      <div
        className="chart-tooltip-row"
        style={{ borderTop: '1px solid var(--jjm-gray-100)', marginTop: 4, paddingTop: 5 }}
      >
        Month total
        <strong>{formatCurrency(base + recovery)}</strong>
      </div>
    </div>
  );
}

export default function Dashboard({ onTrackOrder, onViewBill, onNewOrder }: DashboardProps) {
  const kpiData = useStoreData(getDashboardKPIs);
  const inventory = useStoreData(getInventorySummaries);
  const orderList = useStoreData(getOrderListViewItems);
  const topRented = useStoreData(getTopRentedItems);
  const monthlyRevenue = useStoreData(getMonthlyRevenue);

  /* ---------- Inventory (presentation-only derivation) ---------- */
  const fleet = useMemo(
    () =>
      inventory.reduce(
        (acc, item) => {
          acc.dishTotal += item.totalDishQty;
          acc.dishOut += item.dishOutOnRent;
          acc.dishAvailable += item.dishQty;
          acc.bowlTotal += item.totalBowlQty;
          acc.bowlOut += item.bowlOutOnRent;
          acc.bowlAvailable += item.bowlQty;
          return acc;
        },
        {
          dishTotal: 0,
          dishOut: 0,
          dishAvailable: 0,
          bowlTotal: 0,
          bowlOut: 0,
          bowlAvailable: 0,
        },
      ),
    [inventory],
  );

  const totalPieces = fleet.dishTotal + fleet.bowlTotal;
  const outPieces = fleet.dishOut + fleet.bowlOut;
  const availablePieces = fleet.dishAvailable + fleet.bowlAvailable;
  const utilizationPct = totalPieces > 0 ? (outPieces / totalPieces) * 100 : 0;
  const availabilityPct = totalPieces > 0 ? (availablePieces / totalPieces) * 100 : 0;

  /* ---------- Orders & billing ---------- */
  const liveOrders = useMemo(
    () => orderList.filter((o) => o.status !== 'SETTLED'),
    [orderList],
  );

  const billing = useMemo(() => {
    const billed = orderList.reduce((sum, order) => sum + order.grandTotal, 0);
    const pending = orderList.reduce((sum, order) => sum + order.balanceDue, 0);
    const collected = Math.max(0, billed - pending);
    return {
      billed,
      pending,
      collected,
      pendingShare: billed > 0 ? (pending / billed) * 100 : 0,
      collectedShare: billed > 0 ? (collected / billed) * 100 : 0,
    };
  }, [orderList]);

  const statusData = useMemo(() => {
    const counts = new Map<OrderStatus, number>();
    for (const order of orderList) {
      counts.set(order.status, (counts.get(order.status) ?? 0) + 1);
    }
    return STATUS_ORDER.map((status) => ({
      status,
      label: STATUS_LABELS[status],
      value: counts.get(status) ?? 0,
      color: STATUS_COLORS[status],
    })).filter((entry) => entry.value > 0);
  }, [orderList]);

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
  const recoveryTotal = monthlyRevenue.reduce((sum, m) => sum + m.missingDamage, 0);
  const recoveryShare = revenueTotal > 0 ? Math.round((recoveryTotal / revenueTotal) * 100) : 0;
  const activeRevenueMonths = monthlyRevenue.filter((m) => m.total > 0).length;

  const overdueCount = orderList.filter((o) => o.status === 'OVERDUE').length;
  const liveOrderCount = liveOrders.length;
  const tableOrders = liveOrders.slice(0, 8);
  const lowStockCount = kpiData.lowStockCount;

  const todayStr = useMemo(() => formatToday(), []);

  return (
    <div className="workspace-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Executive Dashboard</h1>
          <p className="page-subtitle">
            Jay Jalaram Rentals · dish &amp; bowl fleet performance · {todayStr}
          </p>
        </div>
        <div className="page-actions">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => { window.location.hash = '#/orders'; }}
          >
            <ClipboardList size={14} />
            View Orders
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={onNewOrder}>
            <Package size={14} />
            New Rental
          </button>
        </div>
      </div>

      {/* KPI cards */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-head">
            <div className="kpi-label">Total Revenue</div>
            <span className="kpi-icon-badge terracotta" aria-hidden="true">
              <IndianRupee size={16} />
            </span>
          </div>
          <div className="kpi-value tabular-nums">{formatCurrency(kpiData.totalRevenue)}</div>
          <div className="kpi-foot">
            {kpiData.totalRevenue > 0 ? (
              <>
                <span className="kpi-delta positive">
                  <ArrowUpRight size={11} />
                  {recoveryShare}%
                </span>
                <span>from missing / damage recovery</span>
              </>
            ) : (
              <>
                <span className="kpi-delta neutral">No sales</span>
                <span>awaiting the first rental</span>
              </>
            )}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-head">
            <div className="kpi-label">Active Rentals</div>
            <span className="kpi-icon-badge peacock" aria-hidden="true">
              <ClipboardList size={16} />
            </span>
          </div>
          <div className="kpi-value tabular-nums">{liveOrderCount}</div>
          <div className="kpi-foot">
            <span className="kpi-delta neutral tabular-nums">{outPieces} pcs</span>
            <span>currently with customers</span>
            {overdueCount > 0 && (
              <span className="kpi-delta negative">
                <AlertCircle size={11} />
                {overdueCount} overdue
              </span>
            )}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-head">
            <div className="kpi-label">Pending Balance Dues</div>
            <span className="kpi-icon-badge gold" aria-hidden="true">
              <Wallet size={16} />
            </span>
          </div>
          <div className="kpi-value tabular-nums">{formatCurrency(kpiData.pendingBalanceDues)}</div>
          <div className="kpi-foot">
            {billing.pending > 0 ? (
              <>
                <span className="kpi-delta negative tabular-nums">
                  {Math.round(billing.pendingShare)}%
                </span>
                <span>of {formatCurrency(billing.billed)} billed</span>
              </>
            ) : (
              <>
                <span className="kpi-delta positive">Cleared</span>
                <span>no outstanding balances</span>
              </>
            )}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-head">
            <div className="kpi-label">Fleet Availability</div>
            <span className="kpi-icon-badge slate" aria-hidden="true">
              <Boxes size={16} />
            </span>
          </div>
          <div className="kpi-value tabular-nums">
            {availablePieces}
            <span className="kpi-value-unit"> / {totalPieces}</span>
          </div>
          <div className="kpi-ratio-bar" aria-hidden="true">
            <div className="kpi-ratio-fill" style={{ width: `${availabilityPct}%` }} />
          </div>
          <div className="kpi-foot">
            {lowStockCount > 0 ? (
              <>
                <span className="kpi-delta negative">
                  <AlertCircle size={11} />
                  {lowStockCount} low
                </span>
                <span>stock level{lowStockCount > 1 ? 's' : ''} need attention</span>
              </>
            ) : (
              <>
                <span className="kpi-delta positive">Healthy</span>
                <span>all stock levels normal</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Dish vs bowl utilization */}
      <div className="util-strip">
        <div className="util-tile">
          <span className="util-tile-icon" aria-hidden="true">
            <Utensils size={17} />
          </span>
          <div className="util-tile-body">
            <div className="util-tile-top">
              <span className="util-tile-label">Dishes out on rent</span>
              <span className="util-tile-number tabular-nums">
                {fleet.dishOut} <span>/ {fleet.dishTotal}</span>
              </span>
            </div>
            <div className="util-tile-bar" aria-hidden="true">
              <div
                className="util-tile-fill"
                style={{ width: `${fleet.dishTotal > 0 ? (fleet.dishOut / fleet.dishTotal) * 100 : 0}%` }}
              />
            </div>
          </div>
        </div>

        <div className="util-tile">
          <span className="util-tile-icon" aria-hidden="true">
            <Soup size={17} />
          </span>
          <div className="util-tile-body">
            <div className="util-tile-top">
              <span className="util-tile-label">Bowls out on rent</span>
              <span className="util-tile-number tabular-nums">
                {fleet.bowlOut} <span>/ {fleet.bowlTotal}</span>
              </span>
            </div>
            <div className="util-tile-bar" aria-hidden="true">
              <div
                className="util-tile-fill teal"
                style={{ width: `${fleet.bowlTotal > 0 ? (fleet.bowlOut / fleet.bowlTotal) * 100 : 0}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Analytics */}
      <section aria-labelledby="analytics-heading" className="dashboard-section">
        <h2 id="analytics-heading" className="section-title">Analytics</h2>

        <div className="dash-row wide-left">
          {/* Revenue vs recovery */}
          <div className="chart-card">
            <div className="chart-card-header">
              <div>
                <h3 className="chart-card-title">Revenue vs Missing / Damage Charges</h3>
                <p className="chart-card-sub">Base rental income and recovery over the last 6 months</p>
              </div>
              <div className="panel-head-actions">
                <div className="chart-legend">
                  <div className="chart-legend-item">
                    <div className="chart-legend-dot" style={{ background: '#C2410C' }} />
                    Base rentals
                  </div>
                  <div className="chart-legend-item">
                    <div className="chart-legend-dot" style={{ background: '#D97706' }} />
                    Missing / damage
                  </div>
                </div>
              </div>
            </div>

            <div className="dash-card-body">
              <div className="chart-value-row">
                <span className="chart-total tabular-nums">{formatCurrency(revenueTotal)}</span>
                <span className="chart-total-caption">6-month revenue</span>
                <span className="chart-total-note">
                  {activeRevenueMonths} active month{activeRevenueMonths === 1 ? '' : 's'}
                </span>
              </div>

              {revenueTotal === 0 ? (
                <div className="empty-state">
                  <div className="empty-state-icon">
                    <IndianRupee size={24} />
                  </div>
                  <h3 className="empty-state-title">No revenue recorded yet</h3>
                  <p className="empty-state-text">
                    Create the first rental order and this trend will start filling in automatically.
                  </p>
                </div>
              ) : (
                <div className="chart-container">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={revenueData} margin={{ top: 8, right: 10, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="dashBaseFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#C2410C" stopOpacity={0.26} />
                          <stop offset="95%" stopColor="#C2410C" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="dashRecoveryFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#D97706" stopOpacity={0.24} />
                          <stop offset="95%" stopColor="#D97706" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                      <XAxis
                        dataKey="month"
                        tick={{ fontSize: 11, fill: '#64748B' }}
                        axisLine={false}
                        tickLine={false}
                        tickMargin={10}
                      />
                      <YAxis
                        tick={{ fontSize: 11, fill: '#64748B' }}
                        axisLine={false}
                        tickLine={false}
                        width={48}
                        tickFormatter={(v: number) => compactCurrency(v)}
                      />
                      <Tooltip
                        content={<RevenueTooltip />}
                        cursor={{ stroke: '#CBD5E1', strokeWidth: 1, strokeDasharray: '3 3' }}
                      />
                      <Area
                        type="monotone"
                        dataKey="BaseRentals"
                        name="Base rentals"
                        stroke="#C2410C"
                        fillOpacity={1}
                        fill="url(#dashBaseFill)"
                        strokeWidth={2}
                        activeDot={{ r: 4, strokeWidth: 2, stroke: '#FFFFFF' }}
                      />
                      <Area
                        type="monotone"
                        dataKey="MissingDamage"
                        name="Missing / damage"
                        stroke="#D97706"
                        fillOpacity={1}
                        fill="url(#dashRecoveryFill)"
                        strokeWidth={2}
                        activeDot={{ r: 4, strokeWidth: 2, stroke: '#FFFFFF' }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          {/* Utilization by set */}
          <div className="chart-card">
            <div className="chart-card-header">
              <div>
                <h3 className="chart-card-title">Inventory Utilization</h3>
                <p className="chart-card-sub">Available vs on rent across the full fleet</p>
              </div>
              <div className="util-legend">
                <span className="util-legend-item">
                  <span className="util-legend-swatch util-sku-avail" />
                  Available
                </span>
                <span className="util-legend-item">
                  <span className="util-legend-swatch util-sku-out" />
                  On rent
                </span>
              </div>
            </div>

            <div className="util-panel">
              {inventory.length === 0 ? (
                <div className="util-empty">
                  <div className="empty-state-icon">
                    <Boxes size={24} />
                  </div>
                  <div className="util-empty-title">No inventory sets</div>
                  <div className="util-empty-text">
                    Add a dish and bowl set to begin tracking availability and utilization.
                  </div>
                </div>
              ) : (
                inventory.map((item) => {
                  const total = item.totalDishQty + item.totalBowlQty;
                  const out = item.dishOutOnRent + item.bowlOutOnRent;
                  const pct = total > 0 ? (out / total) * 100 : 0;
                  const usedPct = Math.min(100, Math.max(0, pct));
                  return (
                    <div key={item.id} className="util-sku">
                      <div className="util-sku-head">
                        <span className="util-sku-name">
                          <span className="inventory-item-code">{item.code}</span>
                          <span>{item.name}</span>
                        </span>
                        <span className="util-sku-pct tabular-nums">{pct.toFixed(0)}% out</span>
                      </div>
                      <div
                        className="util-sku-bar"
                        role="img"
                        aria-label={`${item.name}: ${pct.toFixed(0)} percent out on rent`}
                      >
                        <span className="util-sku-out" style={{ width: `${usedPct}%` }} />
                        <span className="util-sku-avail" style={{ width: `${100 - usedPct}%` }} />
                      </div>
                      <div className="util-sku-pair">
                        <span>
                          <b className="tabular-nums">{item.dishOutOnRent}</b> dishes out
                        </span>
                        <span>
                          <b className="tabular-nums">{item.bowlOutOnRent}</b> bowls out
                        </span>
                        <span className="kpi-foot-note">
                          <b className="tabular-nums">{total}</b> pcs total
                        </span>
                      </div>
                    </div>
                  );
                })
              )}

              <div className="util-total-row">
                <span>Fleet utilization</span>
                <strong className="tabular-nums">{utilizationPct.toFixed(1)}%</strong>
              </div>
            </div>
          </div>
        </div>

        <div className="dash-row even">
          {/* Order status + payment collection */}
          <div className="chart-card">
            <div className="chart-card-header">
              <div>
                <h3 className="chart-card-title">Order Status &amp; Payment Collection</h3>
                <p className="chart-card-sub">
                  {orderList.length} order{orderList.length === 1 ? '' : 's'} · {formatCurrency(billing.collected)} collected
                </p>
              </div>
            </div>

            <div className="health-panel">
              {statusData.length === 0 ? (
                <div className="util-empty">
                  <div className="empty-state-icon">
                    <ClipboardList size={24} />
                  </div>
                  <div className="util-empty-title">No orders yet</div>
                  <div className="util-empty-text">
                    Order status distribution appears here once rentals are booked.
                  </div>
                </div>
              ) : (
                <div className="donut-row">
                  <div className="donut-chart">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={statusData}
                          dataKey="value"
                          nameKey="label"
                          innerRadius="66%"
                          outerRadius="94%"
                          paddingAngle={2}
                          stroke="none"
                          startAngle={90}
                          endAngle={-270}
                        >
                          {statusData.map((entry) => (
                            <Cell key={entry.status} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{
                            background: '#FFFFFF',
                            border: '1px solid var(--jjm-border)',
                            borderRadius: 9,
                            boxShadow: '0 12px 28px -10px rgba(15, 23, 42, 0.18)',
                            fontSize: 12,
                          }}
                          itemStyle={{ color: '#0f172a' }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="donut-center">
                      <span className="donut-center-value tabular-nums">{orderList.length}</span>
                      <span className="donut-center-label">Orders</span>
                    </div>
                  </div>

                  <div className="donut-legend">
                    {statusData.map((entry) => (
                      <div key={entry.status} className="donut-legend-item">
                        <span className="donut-swatch" style={{ background: entry.color }} />
                        <span className="donut-legend-label">{entry.label}</span>
                        <span className="donut-legend-value tabular-nums">{entry.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="collection-block">
                <div className="collection-head">
                  <span className="collection-title">Payment collection</span>
                  <span className="collection-total tabular-nums">{formatCurrency(billing.billed)}</span>
                </div>
                <div
                  className="collection-track"
                  role="img"
                  aria-label={`Collected ${formatCurrency(billing.collected)}, pending ${formatCurrency(billing.pending)}`}
                >
                  <span className="collection-paid" style={{ width: `${billing.collectedShare}%` }} />
                  <span className="collection-pending" style={{ width: `${billing.pendingShare}%` }} />
                </div>
                <div className="collection-legend">
                  <span>
                    Collected <strong className="tabular-nums">{formatCurrency(billing.collected)}</strong>
                  </span>
                  <span>
                    Pending <strong className="tabular-nums">{formatCurrency(billing.pending)}</strong>
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Top rented */}
          <div className="chart-card">
            <div className="chart-card-header">
              <div>
                <h3 className="chart-card-title">Top Rented Sets</h3>
                <p className="chart-card-sub">Ranked by total pieces rented</p>
              </div>
              <span className="kpi-delta neutral tabular-nums">{topRented.length} sets</span>
            </div>

            {topRented.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">
                  <Utensils size={24} />
                </div>
                <h3 className="empty-state-title">Nothing rented yet</h3>
                <p className="empty-state-text">
                  The ranking fills in as soon as the first order is created.
                </p>
              </div>
            ) : (
              <div className="rank-list">
                {topRented.map((item, idx) => {
                  const barClass = idx === 1 ? 'teal' : idx === 2 ? 'gold' : '';
                  return (
                    <div key={item.code} className="rank-item">
                      <div className="rank-head">
                        <span className="rank-name">
                          <span className="inventory-item-code">{item.code}</span>
                          <span>{item.name}</span>
                        </span>
                        <span className="rank-count tabular-nums">{item.timesRented} pcs</span>
                      </div>
                      <div className="rank-track" aria-hidden="true">
                        <div
                          className={`rank-fill ${barClass}`}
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
      <div style={{ marginTop: 20 }}>
        <div className="card">
          <div className="card-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <h2 className="card-title">Live Active Orders</h2>
              {liveOrderCount > 0 && (
                <span className="badge badge-terracotta tabular-nums">{liveOrderCount} open</span>
              )}
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => { window.location.hash = '#/orders'; }}
            >
              View all orders
              <ChevronRight size={14} />
            </button>
          </div>
          <div className="table-container" style={{ border: 'none', boxShadow: 'none', borderRadius: 0 }}>
            {tableOrders.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">
                  <Package size={24} />
                </div>
                <h3 className="empty-state-title">No active orders</h3>
                <p className="empty-state-text">
                  Every rental has been returned and settled. Create a new order to see it here.
                </p>
                <button type="button" className="btn btn-primary btn-sm mt-3" onClick={onNewOrder}>
                  <Package size={14} />
                  New Rental
                </button>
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
                    {tableOrders.map((order) => (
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
                              <div style={{ fontWeight: 600, fontSize: 13 }}>{order.customerName}</div>
                              <a href={`tel:${order.customerPhone}`} className="customer-phone-link tabular-nums" style={{ fontSize: 12 }}>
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
                        <td style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                          <span className="items-summary tabular-nums" title={order.itemsSummary}>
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
