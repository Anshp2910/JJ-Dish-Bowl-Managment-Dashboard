"use client";

import { RentalOrdersTable } from "@/components/orders/rental-table";
import { PageHeader } from "@/components/layout/page-header";

export default function OrdersPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Ledger"
        title="Rental Orders"
        description="Book, track, extend, and settle dish and bowl rentals."
      />
      <RentalOrdersTable />
    </div>
  );
}
