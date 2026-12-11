"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { getRentalOrders } from "@/actions/orders";
import { RentalOrdersTable } from "@/components/orders/rental-table";
import { KPIRow } from "@/components/dashboard/kpi-cards";
import { PageHeader } from "@/components/layout/page-header";
import {
  BarChart3,
  ClipboardList,
  Download,
  IndianRupee,
  Plus,
  Soup,
  Utensils,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatMoney } from "@/lib/utils";

export default function DashboardPage() {
  const query = useQuery({
    queryKey: ["dashboard-kpis"],
    queryFn: async () => {
      const res = await getRentalOrders();
      if (!res.ok) {
        if (res.error?.includes("Unauthorized")) {
          // Redirect to sign-in if not authenticated
          if (typeof window !== "undefined") {
            window.location.href = "/auth/signin?callbackUrl=/dashboard";
          }
          return [];
        }
        throw new Error(res.error);
      }
      return res.orders;
    },
  });

  const orders = query.data ?? [];

  const activeOrders = orders.filter(
    (o) => o.status === "ACTIVE / OUT",
  ).length;
  const totalDishesOut = orders.reduce(
    (acc, o) => acc + (o.dishQuantity - o.dishReturned),
    0,
  );
  const totalBowlsOut = orders.reduce(
    (acc, o) => acc + (o.bowlQuantity - o.bowlReturned),
    0,
  );
  const totalBalance = orders.reduce((acc, o) => acc + o.balanceDue, 0);
  const live = !query.isLoading && !query.isError;

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Overview"
        title="Dashboard"
        description="Real-time overview of your dish and bowl rental operations."
        actions={
          live ? (
            <Badge variant="success">Live system</Badge>
          ) : query.isError ? (
            <Badge variant="danger">Connection issue</Badge>
          ) : (
            <Badge variant="neutral">Connecting…</Badge>
          )
        }
      />

      <KPIRow
        cards={[
          {
            title: "Active Orders",
            value: activeOrders,
            sublabel: "Unreturned orders",
            variant: "destructive",
            icon: <ClipboardList />,
            emphasis: true,
            loading: query.isLoading,
          },
          {
            title: "Dishes Out",
            value: totalDishesOut,
            sublabel: "Pending return",
            variant: "outline",
            icon: <Utensils />,
            loading: query.isLoading,
          },
          {
            title: "Bowls Out",
            value: totalBowlsOut,
            sublabel: "Pending return",
            variant: "secondary",
            icon: <Soup />,
            loading: query.isLoading,
          },
          {
            title: "Balance Receivable",
            value: formatMoney(totalBalance),
            sublabel: "Total less advance",
            variant: totalBalance > 0 ? "destructive" : "success",
            icon: <IndianRupee />,
            emphasis: true,
            loading: query.isLoading,
          },
        ]}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="overflow-hidden lg:col-span-2">
          <CardHeader className="border-b border-border">
            <CardTitle className="text-base">Recent orders</CardTitle>
            <CardDescription>
              Latest rentals with return progress and outstanding balance.
            </CardDescription>
          </CardHeader>
          <RentalOrdersTable />
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Quick actions</CardTitle>
            <CardDescription>
              Jump straight into the tasks you run every day.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            <Button
              onClick={() =>
                document.getElementById("create-drawer-trigger")?.click()
              }
              className="w-full justify-start"
            >
              <Plus /> New rental order
            </Button>
            <Button
              variant="outline"
              className="w-full justify-start"
              onClick={() =>
                document.getElementById("export-button")?.click()
              }
            >
              <Download /> Export Excel
            </Button>
            <Button
              asChild
              variant="ghost"
              className="w-full justify-start text-muted"
            >
              <Link href="/analytics">
                <BarChart3 /> View analytics
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
