"use client";

import type { CSSProperties } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  BarChart3,
  ClipboardList,
  Download,
  IndianRupee,
  PackageCheck,
  Soup,
  Utensils,
  Wallet,
} from "lucide-react";
import { getRentalOrders, type RentalOrderView } from "@/actions/orders";
import { KPIRow } from "@/components/dashboard/kpi-cards";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/layout/page-header";
import { formatMoney } from "@/lib/utils";

/**
 * Recharts renders to SVG and cannot consume Tailwind classes, so chart
 * colours reference the same :root tokens the rest of the UI uses.
 */
const CHART = {
  dishes: "var(--brand-primary)",
  bowls: "var(--brand-secondary)",
  grid: "var(--border-subtle)",
  axis: "var(--text-muted)",
  surface: "var(--bg-surface)",
  cursor: "var(--bg-subtle)",
};

const SLICE_COLORS = [
  "var(--brand-primary)",
  "var(--brand-secondary)",
  "var(--brand-gold)",
  "var(--status-danger-dot)",
  "var(--status-info-dot)",
  "var(--text-caption)",
];

const TOOLTIP_STYLE: CSSProperties = {
  backgroundColor: "var(--bg-surface)",
  border: "1px solid var(--border-subtle)",
  borderRadius: 8,
  boxShadow: "var(--shadow-raised)",
  fontSize: 12,
  color: "var(--text-primary)",
  padding: "8px 12px",
};

const monthLabel = new Intl.DateTimeFormat("en-IN", {
  month: "short",
  year: "numeric",
});

interface MonthlyBucket {
  label: string;
  sortKey: number;
  dishes: number;
  bowls: number;
}

export default function AnalyticsPage() {
  const query = useQuery({
    queryKey: ["analytics"],
    queryFn: async () => {
      const res = await getRentalOrders();
      if (!res.ok) throw new Error(res.error);
      return res.orders;
    },
  });

  const orders: RentalOrderView[] = query.data ?? [];

  const totalOrders = orders.length;
  const activeOrders = orders.filter((o) => o.status === "ACTIVE / OUT").length;
  const totalDishesOut = orders.reduce(
    (acc, o) => acc + (o.dishQuantity - o.dishReturned),
    0,
  );
  const totalBowlsOut = orders.reduce(
    (acc, o) => acc + (o.bowlQuantity - o.bowlReturned),
    0,
  );
  const totalRevenue = orders.reduce((acc, o) => acc + Number(o.total || 0), 0);
  const totalBalance = orders.reduce((acc, o) => acc + o.balanceDue, 0);
  const unpaidOrders = orders.filter((o) => o.balanceDue > 0).length;
  const settledOrders = orders.filter((o) => o.balanceDue <= 0).length;

  // Monthly volume — bucket by calendar month so sorting is numeric, not
  // string-parsed, and take the six most recent months with activity.
  const monthly = new Map<string, MonthlyBucket>();
  for (const order of orders) {
    const d = new Date(order.date);
    if (Number.isNaN(d.getTime())) continue;
    const sortKey = d.getFullYear() * 12 + d.getMonth();
    const key = String(sortKey);
    const bucket =
      monthly.get(key) ??
      ({
        label: monthLabel.format(d),
        sortKey,
        dishes: 0,
        bowls: 0,
      } satisfies MonthlyBucket);
    bucket.dishes += order.dishQuantity;
    bucket.bowls += order.bowlQuantity;
    monthly.set(key, bucket);
  }
  const monthlySeries = [...monthly.values()]
    .sort((a, b) => a.sortKey - b.sortKey)
    .slice(-6);

  // Top customers by revenue
  const customerRevenue = orders.reduce<
    Record<string, { revenue: number; count: number }>
  >((acc, o) => {
    if (!acc[o.customerName]) acc[o.customerName] = { revenue: 0, count: 0 };
    acc[o.customerName].revenue += Number(o.total || 0);
    acc[o.customerName].count += 1;
    return acc;
  }, {});

  const topCustomers = Object.entries(customerRevenue)
    .sort((a, b) => b[1].revenue - a[1].revenue)
    .slice(0, 5);

  const csvEscape = (value: unknown): string => {
    const s = value == null ? "" : String(value);
    if (/[",\n\r]/.test(s) || /^[=+\-@]/.test(s.trim())) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };

  const exportCsv = () => {
    const headers = [
      "ORDER NO",
      "CUSTOMER NAME",
      "TOTAL",
      "ADVANCE",
      "BALANCE DUE",
      "STATUS",
    ];
    const rows = orders.map((o) => [
      o.orderNo,
      o.customerName,
      o.total,
      o.advance,
      o.balanceDue,
      o.status,
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map(csvEscape).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "jay-jalaram-analytics.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const header = (
    <PageHeader
      eyebrow="Performance"
      title="Analytics"
      description="Utilisation, revenue, and balance insights across every rental order."
      actions={
        <Button
          variant="outline"
          onClick={exportCsv}
          disabled={!orders.length}
        >
          <Download className="mr-2 h-4 w-4" aria-hidden="true" />
          Export CSV
        </Button>
      }
    />
  );

  if (query.isLoading) {
    return (
      <div className="space-y-6">
        {header}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} className="space-y-3 p-5" aria-busy="true">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-8 w-20" />
              <Skeleton className="h-3 w-28" />
            </Card>
          ))}
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {Array.from({ length: 2 }).map((_, i) => (
            <Card key={i} className="space-y-4 p-6" aria-busy="true">
              <Skeleton className="h-4 w-48" />
              <Skeleton className="h-3 w-64" />
              <Skeleton className="h-[280px] w-full" />
            </Card>
          ))}
        </div>
        <span className="sr-only">Loading analytics</span>
      </div>
    );
  }

  if (query.isError) {
    return (
      <div className="space-y-6">
        {header}
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-lg border border-danger-border bg-danger-soft p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle
              aria-hidden="true"
              className="mt-0.5 h-5 w-5 shrink-0 text-danger"
            />
            <div>
              <p className="text-sm font-semibold text-danger-text">
                Couldn&apos;t load analytics
              </p>
              <p className="mt-0.5 text-[13px] leading-relaxed text-danger-text">
                {query.error.message}
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => query.refetch()}
            className="shrink-0"
          >
            Try again
          </Button>
        </div>
      </div>
    );
  }

  if (!orders.length) {
    return (
      <div className="space-y-6">
        {header}
        <EmptyState
          icon={BarChart3}
          title="No data to analyse yet"
          description="Analytics build from rental orders. Create your first order and the charts will populate automatically."
          action={
            <Button asChild>
              <Link href="/orders">Go to orders</Link>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {header}

      <KPIRow
        cards={[
          {
            title: "Total Orders",
            value: totalOrders,
            sublabel: "All time",
            variant: "default",
            icon: <ClipboardList />,
          },
          {
            title: "Active Orders",
            value: activeOrders,
            sublabel: "Currently out",
            variant: "destructive",
            icon: <PackageCheck />,
          },
          {
            title: "Dishes Out",
            value: totalDishesOut,
            sublabel: "Pending return",
            variant: "outline",
            icon: <Utensils />,
          },
          {
            title: "Bowls Out",
            value: totalBowlsOut,
            sublabel: "Pending return",
            variant: "outline",
            icon: <Soup />,
          },
          {
            title: "Total Revenue",
            value: formatMoney(totalRevenue),
            sublabel: "Across all orders",
            variant: "success",
            icon: <IndianRupee />,
            emphasis: true,
          },
          {
            title: "Balance Receivable",
            value: formatMoney(totalBalance),
            sublabel: `${unpaidOrders} unpaid ${
              unpaidOrders === 1 ? "order" : "orders"
            }`,
            variant: totalBalance > 0 ? "destructive" : "success",
            icon: <Wallet />,
            emphasis: true,
          },
        ]}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="font-display text-base tracking-tight">
              Dish vs bowl volume
            </CardTitle>
            <CardDescription>Rental volume by month, last six months</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="mb-4 flex items-center gap-4 text-[11px] font-medium text-muted">
              <span className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full bg-brand"
                />
                Dishes
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full bg-teal"
                />
                Bowls
              </span>
            </div>
            <div
              className="h-[280px] w-full"
              role="img"
              aria-label="Stacked bar chart of dish and bowl rental volume over the last six months"
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={monthlySeries}
                  margin={{ top: 4, right: 4, left: -12, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke={CHART.grid}
                  />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: CHART.axis }}
                    tickLine={false}
                    axisLine={{ stroke: CHART.grid }}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: CHART.axis }}
                    tickLine={false}
                    axisLine={false}
                    allowDecimals={false}
                    width={44}
                  />
                  <Tooltip
                    cursor={{ fill: CHART.cursor }}
                    contentStyle={TOOLTIP_STYLE}
                  />
                  <Bar
                    dataKey="dishes"
                    name="Dishes"
                    fill={CHART.dishes}
                    radius={[4, 4, 0, 0]}
                    stackId="volume"
                  />
                  <Bar
                    dataKey="bowls"
                    name="Bowls"
                    fill={CHART.bowls}
                    radius={[4, 4, 0, 0]}
                    stackId="volume"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="font-display text-base tracking-tight">
              Top customers
            </CardTitle>
            <CardDescription>
              Repeat customers ranked by total rental value
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div
              className="h-[180px] w-full"
              role="img"
              aria-label="Donut chart of revenue share by top customer"
            >
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={topCustomers.map(([name, data]) => ({
                      name,
                      value: data.revenue,
                    }))}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={80}
                    paddingAngle={2}
                    stroke={CHART.surface}
                    strokeWidth={2}
                    isAnimationActive={false}
                  >
                    {topCustomers.map((_, index) => (
                      <Cell
                        key={`slice-${index}`}
                        fill={SLICE_COLORS[index % SLICE_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    formatter={(value) => formatMoney(Number(value))}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <ul className="mt-2 divide-y divide-border border-t border-border">
              {topCustomers.map(([name, data], index) => (
                <li
                  key={name}
                  className="flex items-center justify-between gap-3 py-2.5"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{
                        backgroundColor:
                          SLICE_COLORS[index % SLICE_COLORS.length],
                      }}
                    />
                    <span className="truncate text-[13px] font-medium text-ink">
                      {name}
                    </span>
                    <span className="shrink-0 text-[11px] tabular-nums text-caption">
                      {data.count} {data.count === 1 ? "order" : "orders"}
                    </span>
                  </span>
                  <span className="shrink-0 text-[13px] font-semibold tabular-nums text-ink">
                    {formatMoney(data.revenue)}
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="font-display text-base tracking-tight">
            Balance ageing
          </CardTitle>
          <CardDescription>
            Outstanding settlement across the order book
          </CardDescription>
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-3">
            <div className="bg-surface p-4">
              <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                Receivable
              </dt>
              <dd className="mt-2 text-xl font-bold leading-none tabular-nums text-ink">
                {formatMoney(totalBalance)}
              </dd>
              <p className="mt-1.5 text-[11px] text-muted">
                Still owed by customers
              </p>
            </div>
            <div className="bg-surface p-4">
              <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                Unpaid orders
              </dt>
              <dd className="mt-2 text-xl font-bold leading-none tabular-nums text-ink">
                {unpaidOrders}
              </dd>
              <p className="mt-1.5 text-[11px] text-muted">
                Balance greater than zero
              </p>
            </div>
            <div className="bg-surface p-4">
              <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                Settled
              </dt>
              <dd className="mt-2 text-xl font-bold leading-none tabular-nums text-ink">
                {settledOrders}
              </dd>
              <p className="mt-1.5 text-[11px] text-muted">Paid in full</p>
            </div>
          </dl>
        </CardContent>
      </Card>
    </div>
  );
}
