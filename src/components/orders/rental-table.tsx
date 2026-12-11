"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  useReactTable,
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  type SortingState,
} from "@tanstack/react-table";
import {
  getRentalOrders,
  createRentalOrder,
  returnCheckIn,
  deleteRentalOrder,
  importExcel,
  exportExcel,
} from "@/actions/orders";
import type { RentalOrderView } from "@/actions/orders";
import type { DeleteOrderInput } from "@lib/validations";
import { Badge, type BadgeVariant } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TableSkeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useToast } from "@/components/ui/toast";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpDown,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ClipboardX,
  Download,
  Loader2,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import { cn, formatDate, formatMoney, toDateTimeLocalValue } from "@/lib/utils";

const columnHelper = createColumnHelper<RentalOrderView>();

type StatusMeta = { label: string; variant: BadgeVariant };

const STATUS_META: Record<string, StatusMeta> = {
  "ACTIVE / OUT": { label: "Active", variant: "success" },
  "PARTIAL RETURN": { label: "Partial", variant: "warning" },
  "RETURNED (UNPAID)": { label: "Unpaid return", variant: "warning" },
  "COMPLETED / SETTLED": { label: "Settled", variant: "success" },
  OVERDUE: { label: "Overdue", variant: "danger" },
};

const STATUS_OPTIONS = [
  "ACTIVE / OUT",
  "PARTIAL RETURN",
  "RETURNED (UNPAID)",
  "COMPLETED / SETTLED",
] as const;

function getStatusMeta(status: string): StatusMeta {
  const meta = STATUS_META[status];
  return meta ?? { label: status, variant: "neutral" };
}

const NUMERIC_COLUMNS = new Set([
  "dishReturned",
  "bowlReturned",
  "balanceDue",
  "durationDays",
  "actions",
]);

const ALL = "__all__";

interface RentalOrdersTableProps {
  /**
   * Dashboard embedding: hides page-level filters and action buttons, shows a
   * shorter page size, and keeps the DOM hooks used by dashboard Quick Actions.
   */
  compact?: boolean;
}

export function RentalOrdersTable({ compact = false }: RentalOrdersTableProps) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const importInputRef = useRef<HTMLInputElement>(null);

  const [search, setSearch] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(compact ? 8 : 25);
  const [sorting, setSorting] = useState<SortingState>([
    { id: "date", desc: true },
  ]);

  const [returnOpen, setReturnOpen] = useState(false);
  const [returnOrder, setReturnOrder] = useState<RentalOrderView | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteOrder, setDeleteOrder] = useState<RentalOrderView | null>(null);
  const [csrfToken, setCsrfToken] = useState<string | null>(null);

  useEffect(() => {
    // Abort on unmount: navigating away mid-request would otherwise log a
    // "Failed to fetch" error and try to set state on an unmounted component.
    const controller = new AbortController();
    // React cleanup only runs for client-side navigation. A full page load
    // (pagehide) tears the page down without it, so abort there as well.
    const abort = () => controller.abort();
    window.addEventListener("pagehide", abort);

    async function fetchCsrfToken() {
      try {
        const res = await fetch("/api/csrf/token", { signal: controller.signal });
        const data = await res.json();
        setCsrfToken(data.csrfToken);
      } catch (err) {
        if (controller.signal.aborted) return;
        if (err instanceof DOMException && err.name === "AbortError") return;
        console.error("Failed to fetch CSRF token", err);
      }
    }

    fetchCsrfToken();
    return () => {
      controller.abort();
      window.removeEventListener("pagehide", abort);
    };
  }, []);

  const query = useQuery({
    queryKey: ["rental-orders"],
    queryFn: async () => {
      const res = await getRentalOrders();
      if (!res.ok) throw new Error(res.error);
      return res.orders;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (data: DeleteOrderInput) => {
      const res = await deleteRentalOrder({
        ...data,
        csrfToken: csrfToken ?? undefined,
      });
      if (!res.ok) throw new Error(res.error || "Delete failed");
      return res;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["rental-orders"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-kpis"] });
      queryClient.invalidateQueries({ queryKey: ["analytics"] });
      toast({ title: "Order deleted", type: "success" });
    },
    onError: (err: unknown) => {
      toast({
        title: "Delete failed",
        description: String(err),
        type: "destructive",
      });
    },
  });

  const importMutation = useMutation({
    mutationFn: async (fd: FormData) => {
      if (csrfToken) fd.set("csrfToken", csrfToken);
      const res = await importExcel(fd);
      if (!res.ok) throw new Error(res.error || "Import failed");
      return res;
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["rental-orders"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-kpis"] });
      queryClient.invalidateQueries({ queryKey: ["analytics"] });
      toast({
        title: `Imported ${res.imported} ${res.imported === 1 ? "order" : "orders"}`,
        type: "success",
      });
    },
    onError: (err: unknown) => {
      toast({
        title: "Import failed",
        description: String(err),
        type: "destructive",
      });
    },
  });

  const exportMutation = useMutation({
    mutationFn: async (filters: {
      dateFrom?: string;
      dateTo?: string;
      search?: string;
      statusFilter?: string;
    }) => {
      const res = await exportExcel(filters);
      if (!res.ok) throw new Error(res.error || "Export failed");
      if (!res.buffer) throw new Error("Export returned no data");
      const bytes = Uint8Array.from(atob(res.buffer), (c) => c.charCodeAt(0));
      const blob = new Blob([bytes], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "jay-jalaram-rental-orders.xlsx";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      return res;
    },
    onSuccess: () => {
      toast({ title: "Exported to Excel", type: "success" });
    },
    onError: (err: unknown) => {
      toast({
        title: "Export failed",
        description: String(err),
        type: "destructive",
      });
    },
  });

  const filteredOrders = useMemo(() => {
    let result = query.data ?? [];
    if (search.trim()) {
      const s = search.trim().toLowerCase();
      result = result.filter(
        (o) =>
          o.orderNo.toLowerCase().includes(s) ||
          o.customerName.toLowerCase().includes(s),
      );
    }
    if (dateFrom) {
      result = result.filter((o) => new Date(o.date) >= new Date(dateFrom));
    }
    if (dateTo) {
      const endOfDay = new Date(dateTo);
      endOfDay.setHours(23, 59, 59, 999);
      result = result.filter((o) => new Date(o.date) <= endOfDay);
    }
    if (statusFilter) {
      result = result.filter((o) => o.status === statusFilter);
    }
    return result;
  }, [query.data, search, dateFrom, dateTo, statusFilter]);

  const columns = [
    columnHelper.accessor("orderNo", {
      header: "Order",
      cell: (info) => {
        const row = info.row.original;
        return (
          <div className="min-w-0">
            <p
              className="whitespace-nowrap font-semibold tabular-nums text-ink"
              title={`Booked ${formatDate(row.orderDate)}`}
            >
              {info.getValue()}
            </p>
            {compact && (
              <p className="mt-0.5 whitespace-nowrap text-[11px] tabular-nums text-caption">
                {formatDate(row.date)}
              </p>
            )}
          </div>
        );
      },
    }),
    columnHelper.accessor("customerName", {
      header: "Customer",
      cell: (info) => (
        <p className="max-w-[180px] truncate font-medium text-ink">
          {info.getValue()}
        </p>
      ),
    }),
    columnHelper.accessor("date", {
      header: "Event date",
      cell: (info) => {
        const row = info.row.original;
        return (
          <div className="whitespace-nowrap">
            <span className="tabular-nums text-body">
              {formatDate(info.getValue())}
            </span>
            <span className="mt-0.5 block text-[11px] tabular-nums text-caption">
              {row.durationDays}d{!row.returnedDate ? " · live" : ""}
            </span>
          </div>
        );
      },
    }),
    columnHelper.accessor("dishReturned", {
      header: "Dishes",
      cell: (info) => (
        <ReturnProgress
          returned={info.getValue()}
          total={info.row.original.dishQuantity}
          tone="success"
        />
      ),
    }),
    columnHelper.accessor("bowlReturned", {
      header: "Bowls",
      cell: (info) => (
        <ReturnProgress
          returned={info.getValue()}
          total={info.row.original.bowlQuantity}
          tone="teal"
        />
      ),
    }),
    columnHelper.accessor("status", {
      header: "Status",
      cell: (info) => {
        const status = info.getValue();
        const meta = getStatusMeta(status);
        return (
          <Badge variant={meta.variant} title={status}>
            {meta.label}
          </Badge>
        );
      },
    }),
    columnHelper.accessor("balanceDue", {
      header: "Balance due",
      cell: (info) => {
        const amount = info.getValue();
        return (
          <span
            className={cn(
              "whitespace-nowrap tabular-nums font-semibold",
              amount > 0 ? "text-danger-text" : "text-success-text",
            )}
          >
            {formatMoney(amount)}
          </span>
        );
      },
    }),
    columnHelper.accessor((row) => row, {
      id: "actions",
      header: "Actions",
      enableSorting: false,
      cell: (info) => {
        const order = info.row.original;
        return (
          <div className="flex items-center justify-end gap-1">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setReturnOrder(order);
                setReturnOpen(true);
              }}
              disabled={order.status === "COMPLETED / SETTLED"}
              title={
                order.status === "COMPLETED / SETTLED"
                  ? "This order is already settled"
                  : `Check in a return for ${order.orderNo}`
              }
            >
              <RotateCcw className="h-3.5 w-3.5 2xl:mr-1.5" />
              <span className="hidden 2xl:inline">Return</span>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-9 w-9 text-muted hover:bg-danger-soft hover:text-danger-text"
              aria-label={`Delete order ${order.orderNo}`}
              onClick={() => {
                setDeleteOrder(order);
                setDeleteOpen(true);
              }}
              disabled={deleteMutation.isPending}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        );
      },
    }),
  ];

  const table = useReactTable({
    data: filteredOrders,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    state: {
      pagination: { pageIndex: page, pageSize },
      sorting,
    },
    onPaginationChange: (updater) => {
      const next =
        typeof updater === "function"
          ? updater({ pageIndex: page, pageSize })
          : updater;
      setPage(next.pageIndex);
      setPageSize(next.pageSize);
    },
    onSortingChange: setSorting,
    autoResetPageIndex: false,
  });

  const invalidateOrderQueries = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["rental-orders"] });
    queryClient.invalidateQueries({ queryKey: ["dashboard-kpis"] });
    queryClient.invalidateQueries({ queryKey: ["analytics"] });
  }, [queryClient]);

  // A narrower filter can leave the current page out of range.
  useEffect(() => {
    setPage(0);
  }, [search, dateFrom, dateTo, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / pageSize));
  useEffect(() => {
    if (page > totalPages - 1) setPage(totalPages - 1);
  }, [page, totalPages]);

  const hasActiveFilters = Boolean(
    search.trim() || dateFrom || dateTo || statusFilter,
  );

  const resetFilters = () => {
    setSearch("");
    setDateFrom("");
    setDateTo("");
    setStatusFilter("");
  };

  const openCreateDrawer = () => {
    document.getElementById("create-drawer-trigger")?.click();
  };

  const handleExport = () => {
    exportMutation.mutate({ dateFrom, dateTo, search, statusFilter });
  };

  const pageIndex = table.getState().pagination.pageIndex;
  const firstRow =
    filteredOrders.length === 0 ? 0 : pageIndex * pageSize + 1;
  const lastRow = Math.min(
    (pageIndex + 1) * pageSize,
    filteredOrders.length,
  );
  const rows = table.getRowModel().rows;

  return (
    <div
      className={cn(
        "overflow-hidden",
        !compact && "rounded-lg border border-border bg-surface shadow-card",
      )}
    >
      {/* Toolbar */}
      <div className="border-b border-border bg-surface p-4 sm:p-5">
        {!compact && (
          <div className="mb-4 flex flex-wrap items-center justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => importInputRef.current?.click()}
              disabled={importMutation.isPending}
            >
              {importMutation.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Upload className="mr-2 h-4 w-4" />
              )}
              {importMutation.isPending ? "Importing…" : "Import"}
            </Button>
            <input
              ref={importInputRef}
              type="file"
              accept=".xlsx,.xls"
              className="hidden"
              aria-label="Import rental orders from Excel"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  const fd = new FormData();
                  fd.set("file", file);
                  importMutation.mutate(fd);
                }
                e.target.value = "";
              }}
            />
            <Button
              id="export-button"
              variant="outline"
              onClick={handleExport}
              disabled={exportMutation.isPending}
            >
              {exportMutation.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Download className="mr-2 h-4 w-4" />
              )}
              {exportMutation.isPending ? "Exporting…" : "Export"}
            </Button>
            <Button onClick={openCreateDrawer}>
              <Plus className="mr-2 h-4 w-4" />
              New order
            </Button>
          </div>
        )}

        <div
          className={cn(
            "grid gap-3",
            compact
              ? "sm:grid-cols-[minmax(0,1fr)_170px]"
              : "sm:grid-cols-2 xl:grid-cols-[minmax(0,1.4fr)_180px_160px_160px]",
          )}
        >
          <div className="space-y-1.5">
            <Label
              htmlFor="order-search"
              className="text-[11px] uppercase tracking-[0.08em] text-caption"
            >
              Search
            </Label>
            <div className="relative">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-caption"
              />
              <Input
                id="order-search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Order # or customer"
                className="pl-9"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label
              htmlFor="status-filter"
              className="text-[11px] uppercase tracking-[0.08em] text-caption"
            >
              Status
            </Label>
            <Select
              value={statusFilter || ALL}
              onValueChange={(value) =>
                setStatusFilter(value === ALL ? "" : value)
              }
            >
              <SelectTrigger id="status-filter">
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>All statuses</SelectItem>
                {STATUS_OPTIONS.map((status) => (
                  <SelectItem key={status} value={status}>
                    {getStatusMeta(status).label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {!compact && (
            <>
              <div className="space-y-1.5">
                <Label
                  htmlFor="date-from"
                  className="text-[11px] uppercase tracking-[0.08em] text-caption"
                >
                  From
                </Label>
                <Input
                  id="date-from"
                  type="date"
                  value={dateFrom}
                  max={dateTo || undefined}
                  onChange={(e) => setDateFrom(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label
                  htmlFor="date-to"
                  className="text-[11px] uppercase tracking-[0.08em] text-caption"
                >
                  To
                </Label>
                <Input
                  id="date-to"
                  type="date"
                  value={dateTo}
                  min={dateFrom || undefined}
                  onChange={(e) => setDateTo(e.target.value)}
                />
              </div>
            </>
          )}
        </div>
      </div>

      {/* Body */}
      {query.isLoading ? (
        <TableSkeleton
          rows={compact ? 6 : 8}
          columns={compact ? 6 : 9}
        />
      ) : query.isError ? (
        <div className="p-4 sm:p-6">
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
                  Couldn&apos;t load rental orders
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
      ) : rows.length === 0 ? (
        <div className="p-4 sm:p-6">
          <EmptyState
            icon={ClipboardX}
            title={hasActiveFilters ? "No matching orders" : "No rental orders yet"}
            description={
              hasActiveFilters
                ? "No orders match the current search and filters. Clear them to see the full ledger."
                : "Create your first rental order to start tracking dishes, bowls, returns, and balances."
            }
            action={
              hasActiveFilters ? (
                <Button variant="outline" onClick={resetFilters}>
                  Reset filters
                </Button>
              ) : (
                <Button onClick={openCreateDrawer}>
                  <Plus className="mr-2 h-4 w-4" />
                  New order
                </Button>
              )
            }
            className={compact ? "py-10" : undefined}
          />
        </div>
      ) : (
        <>
          <Table aria-rowcount={filteredOrders.length + 1}>
            <TableCaption className="sr-only">
              Rental orders with order number, customer, event date, returned
              quantities, status, balance due, duration, and actions
            </TableCaption>
            <TableHeader>
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow
                  key={headerGroup.id}
                  className="hover:bg-transparent"
                  aria-rowindex={1}
                >
                  {headerGroup.headers.map((header) => {
                    const numeric = NUMERIC_COLUMNS.has(header.column.id);
                    const sorted = header.column.getIsSorted();
                    return (
                      <TableHead
                        key={header.id}
                        scope="col"
                        className={cn(
                          "h-10",
                          numeric && "text-right",
                        )}
                        aria-sort={
                          sorted === "asc"
                            ? "ascending"
                            : sorted === "desc"
                              ? "descending"
                              : "none"
                        }
                      >
                        {header.isPlaceholder ? null : header.column.getCanSort() ? (
                          <button
                            type="button"
                            onClick={header.column.getToggleSortingHandler()}
                            className={cn(
                              "group inline-flex w-full items-center gap-1.5 rounded-sm text-left transition-colors hover:text-body focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-gold/25",
                              numeric && "justify-end",
                            )}
                            aria-label={`Sort by ${header.column.id}`}
                          >
                            {flexRender(
                              header.column.columnDef.header,
                              header.getContext(),
                            )}
                            {sorted === "asc" ? (
                              <ChevronUp
                                aria-hidden="true"
                                className="h-3.5 w-3.5 text-brand"
                              />
                            ) : sorted === "desc" ? (
                              <ChevronDown
                                aria-hidden="true"
                                className="h-3.5 w-3.5 text-brand"
                              />
                            ) : (
                              <ArrowUpDown
                                aria-hidden="true"
                                className="h-3.5 w-3.5 text-caption opacity-0 transition-opacity group-hover:opacity-100"
                              />
                            )}
                          </button>
                        ) : (
                          flexRender(
                            header.column.columnDef.header,
                            header.getContext(),
                          )
                        )}
                      </TableHead>
                    );
                  })}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {rows.map((row, rowIndex) => (
                <TableRow
                  key={row.original.id}
                  className="h-[52px]"
                  aria-rowindex={pageIndex * pageSize + rowIndex + 2}
                >
                  {row.getVisibleCells().map((cell) => {
                    const numeric = NUMERIC_COLUMNS.has(cell.column.id);
                    return (
                      <TableCell
                        key={cell.id}
                        className={cn(
                          "py-2.5",
                          numeric && "text-right",
                        )}
                      >
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext(),
                        )}
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {/* Footer */}
          {compact ? (
            <div className="flex items-center justify-between border-t border-border px-4 py-3">
              <p className="text-[13px] tabular-nums text-muted">
                Showing {lastRow} of {filteredOrders.length}
              </p>
              <Button asChild variant="ghost" size="sm">
                <Link href="/orders">
                  View all orders
                  <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>
          ) : (
            <div className="flex flex-col gap-3 border-t border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[13px] tabular-nums text-muted">
                Showing <span className="font-medium text-body">{firstRow}</span>
                {"–"}
                <span className="font-medium text-body">{lastRow}</span> of{" "}
                <span className="font-medium text-body">
                  {filteredOrders.length}
                </span>{" "}
                {filteredOrders.length === 1 ? "order" : "orders"}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <span className="hidden text-[12px] text-caption sm:inline">
                  Rows
                </span>
                <Select
                  value={String(pageSize)}
                  onValueChange={(value) => {
                    setPageSize(Number(value));
                    setPage(0);
                  }}
                >
                  <SelectTrigger
                    className="h-9 w-[84px] text-[13px]"
                    aria-label="Rows per page"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[10, 25, 50, 100].map((size) => (
                      <SelectItem key={size} value={String(size)}>
                        {size}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <div className="flex items-center gap-1">
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-9 w-9"
                    onClick={() => setPage((current) => Math.max(0, current - 1))}
                    disabled={pageIndex === 0}
                    aria-label="Previous page"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <span className="min-w-[86px] text-center text-[13px] tabular-nums text-muted">
                    Page {pageIndex + 1} of {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-9 w-9"
                    onClick={() =>
                      setPage((current) =>
                        Math.min(totalPages - 1, current + 1),
                      )
                    }
                    disabled={pageIndex >= totalPages - 1}
                    aria-label="Next page"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Dashboard Quick Actions click these DOM hooks. */}
      {compact && (
        <button
          id="export-button"
          type="button"
          className="hidden"
          onClick={handleExport}
          aria-hidden="true"
          tabIndex={-1}
        />
      )}

      <CreateOrderDrawer
        csrfToken={csrfToken}
        onCreated={invalidateOrderQueries}
      />
      <ReturnCheckInModal
        open={returnOpen}
        onOpenChange={setReturnOpen}
        order={returnOrder}
        csrfToken={csrfToken}
        onReturned={invalidateOrderQueries}
      />
      <DeleteConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        order={deleteOrder}
        isPending={deleteMutation.isPending}
        onConfirm={() => {
          if (deleteOrder) deleteMutation.mutate({ id: deleteOrder.id });
        }}
      />
    </div>
  );
}

function ReturnProgress({
  returned,
  total,
  tone,
}: {
  returned: number;
  total: number;
  tone: "success" | "teal";
}) {
  const pct =
    total > 0 ? Math.min(100, Math.round((returned / total) * 100)) : 0;

  return (
    <div className="flex min-w-[132px] items-center justify-end gap-2.5">
      <span className="whitespace-nowrap tabular-nums text-[13px] text-body">
        <span className="font-semibold text-ink">{returned}</span>
        <span className="text-caption"> / {total}</span>
      </span>
      <span
        className="h-1.5 w-16 overflow-hidden rounded-full bg-subtle-strong"
        aria-hidden="true"
      >
        <span
          className={cn(
            "block h-full rounded-full transition-all duration-300",
            tone === "success" ? "bg-success" : "bg-teal",
          )}
          style={{ width: `${pct}%` }}
        />
      </span>
      <span className="sr-only">{pct}% returned</span>
    </div>
  );
}

function CreateOrderDrawer({
  csrfToken,
  onCreated,
}: {
  csrfToken: string | null;
  onCreated: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(() => {
    const now = toDateTimeLocalValue();
    return {
      orderNo: "",
      customerName: "",
      dishQuantity: "",
      bowlQuantity: "",
      orderDate: now,
      date: now,
      total: "",
      advance: "",
    };
  });
  const [isCreating, setIsCreating] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isCreating) return;
    setIsCreating(true);

    const res = await createRentalOrder({
      orderNo: form.orderNo,
      customerName: form.customerName,
      dishQuantity: Number(form.dishQuantity || 0),
      bowlQuantity: Number(form.bowlQuantity || 0),
      orderDate: form.orderDate,
      date: form.date,
      total: Number(form.total || 0),
      advance: Number(form.advance || 0),
      csrfToken: csrfToken ?? undefined,
    });

    setIsCreating(false);

    if (res.ok) {
      setOpen(false);
      const now = toDateTimeLocalValue();
      setForm({
        orderNo: "",
        customerName: "",
        dishQuantity: "",
        bowlQuantity: "",
        orderDate: now,
        date: now,
        total: "",
        advance: "",
      });
      onCreated();
      toast({ title: "Order created", type: "success" });
    } else {
      toast({
        title: "Create failed",
        description: res.error,
        type: "destructive",
      });
    }
  };

  const totalItems =
    Number(form.dishQuantity || 0) + Number(form.bowlQuantity || 0);
  const balanceDue = Number(form.total || 0) - Number(form.advance || 0);

  return (
    <>
      <Button
        id="create-drawer-trigger"
        type="button"
        className="hidden"
        onClick={() => setOpen(true)}
        aria-hidden="true"
        tabIndex={-1}
      />
      <Sheet
        open={open}
        onOpenChange={(next) => {
          if (!isCreating) setOpen(next);
        }}
      >
        <SheetContent className="max-w-[560px]">
          <SheetHeader>
            <SheetTitle>Create rental order</SheetTitle>
            <SheetDescription>
              Record a new dish and bowl rental with customer, dates, and
              payment details.
            </SheetDescription>
          </SheetHeader>

          <form onSubmit={handleSubmit} className="flex flex-1 flex-col gap-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="create-order-no">Order number</Label>
                <Input
                  id="create-order-no"
                  value={form.orderNo}
                  onChange={(e) =>
                    setForm({ ...form, orderNo: e.target.value })
                  }
                  maxLength={32}
                  placeholder="JJ-2026-001"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="create-customer">Customer name</Label>
                <Input
                  id="create-customer"
                  value={form.customerName}
                  onChange={(e) =>
                    setForm({ ...form, customerName: e.target.value })
                  }
                  maxLength={100}
                  placeholder="Customer or venue"
                  required
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="create-order-date">Order date</Label>
                <Input
                  id="create-order-date"
                  type="datetime-local"
                  value={form.orderDate}
                  onChange={(e) =>
                    setForm({ ...form, orderDate: e.target.value })
                  }
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="create-event-date">Event date</Label>
                <Input
                  id="create-event-date"
                  type="datetime-local"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="create-dish-qty">Dish quantity</Label>
                <Input
                  id="create-dish-qty"
                  type="number"
                  min="0"
                  step="1"
                  inputMode="numeric"
                  value={form.dishQuantity}
                  onChange={(e) =>
                    setForm({ ...form, dishQuantity: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="create-bowl-qty">Bowl quantity</Label>
                <Input
                  id="create-bowl-qty"
                  type="number"
                  min="0"
                  step="1"
                  inputMode="numeric"
                  value={form.bowlQuantity}
                  onChange={(e) =>
                    setForm({ ...form, bowlQuantity: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="create-total">Total (₹)</Label>
                <Input
                  id="create-total"
                  type="number"
                  step="0.01"
                  min="0"
                  inputMode="decimal"
                  value={form.total}
                  onChange={(e) => setForm({ ...form, total: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="create-advance">Advance (₹)</Label>
                <Input
                  id="create-advance"
                  type="number"
                  step="0.01"
                  min="0"
                  inputMode="decimal"
                  value={form.advance}
                  onChange={(e) =>
                    setForm({ ...form, advance: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-subtle/70 p-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-caption">
                  Total items
                </p>
                <p className="mt-1 text-lg font-semibold tabular-nums text-ink">
                  {totalItems}
                </p>
              </div>
              <div className="border-l border-border pl-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-caption">
                  Balance due
                </p>
                <p
                  className={cn(
                    "mt-1 text-lg font-semibold tabular-nums",
                    balanceDue > 0 ? "text-danger-text" : "text-success-text",
                  )}
                >
                  {formatMoney(balanceDue)}
                </p>
              </div>
            </div>

            <SheetFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
                disabled={isCreating}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isCreating}>
                {isCreating ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating…
                  </>
                ) : (
                  "Create order"
                )}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>
    </>
  );
}

function ReturnCheckInModal({
  open,
  onOpenChange,
  order,
  csrfToken,
  onReturned,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order: RentalOrderView | null;
  csrfToken: string | null;
  onReturned: () => void;
}) {
  const [form, setForm] = useState({
    dishReturned: "",
    bowlReturned: "",
    returnedDate: "",
  });
  const [isReturning, setIsReturning] = useState(false);
  const { toast } = useToast();

  // Prefill from the order so a partial return continues from what is already
  // checked in instead of silently dropping earlier returns.
  useEffect(() => {
    if (!open || !order) return;
    setForm({
      dishReturned: String(order.dishReturned),
      bowlReturned: String(order.bowlReturned),
      returnedDate: toDateTimeLocalValue(),
    });
  }, [open, order]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!order || isReturning) return;

    setIsReturning(true);
    const res = await returnCheckIn({
      id: order.id,
      dishReturned: Number(form.dishReturned || 0),
      bowlReturned: Number(form.bowlReturned || 0),
      returnedDate: form.returnedDate,
      csrfToken: csrfToken ?? undefined,
    });
    setIsReturning(false);

    if (res.ok) {
      onOpenChange(false);
      onReturned();
      toast({ title: "Return checked in", type: "success" });
    } else {
      toast({
        title: "Return failed",
        description: res.error,
        type: "destructive",
      });
    }
  };

  if (!order) return null;

  const meta = getStatusMeta(order.status);
  const dishOutstanding = Math.max(0, order.dishQuantity - order.dishReturned);
  const bowlOutstanding = Math.max(0, order.bowlQuantity - order.bowlReturned);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!isReturning) onOpenChange(next);
      }}
    >
      <DialogTrigger asChild>
        <button type="button" className="hidden" aria-hidden="true" />
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Return check-in</DialogTitle>
          <DialogDescription>
            Record the dishes and bowls returned for {order.customerName}.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-lg border border-border bg-subtle/70 px-4 py-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-caption">
              Order
            </p>
            <p className="mt-0.5 font-semibold tabular-nums text-ink">
              {order.orderNo}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-caption">
              Customer
            </p>
            <p className="mt-0.5 font-medium text-ink">{order.customerName}</p>
          </div>
          <Badge variant={meta.variant} className="ml-auto" title={order.status}>
            {meta.label}
          </Badge>
        </div>

        <form onSubmit={handleSubmit} className="grid gap-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="return-dish">Dishes returned</Label>
              <Input
                id="return-dish"
                type="number"
                min="0"
                max={order.dishQuantity}
                step="1"
                inputMode="numeric"
                value={form.dishReturned}
                onChange={(e) =>
                  setForm({ ...form, dishReturned: e.target.value })
                }
                required
              />
              <p className="text-[11px] tabular-nums text-caption">
                {dishOutstanding} of {order.dishQuantity} still out
              </p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="return-bowl">Bowls returned</Label>
              <Input
                id="return-bowl"
                type="number"
                min="0"
                max={order.bowlQuantity}
                step="1"
                inputMode="numeric"
                value={form.bowlReturned}
                onChange={(e) =>
                  setForm({ ...form, bowlReturned: e.target.value })
                }
                required
              />
              <p className="text-[11px] tabular-nums text-caption">
                {bowlOutstanding} of {order.bowlQuantity} still out
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="return-date">Returned on</Label>
            <Input
              id="return-date"
              type="datetime-local"
              value={form.returnedDate}
              onChange={(e) =>
                setForm({ ...form, returnedDate: e.target.value })
              }
              required
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isReturning}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={
                isReturning ||
                form.dishReturned === "" ||
                form.bowlReturned === "" ||
                form.returnedDate === ""
              }
            >
              {isReturning ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving…
                </>
              ) : (
                "Confirm return"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DeleteConfirmDialog({
  open,
  onOpenChange,
  order,
  onConfirm,
  isPending,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order: RentalOrderView | null;
  onConfirm: () => void;
  isPending: boolean;
}) {
  if (!order) return null;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!isPending) onOpenChange(next);
      }}
    >
      <DialogTrigger asChild>
        <button type="button" className="hidden" aria-hidden="true" />
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete order</DialogTitle>
          <DialogDescription>
            This permanently removes order {order.orderNo} for{" "}
            {order.customerName}, including its return history. This cannot be
            undone.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-start gap-3 rounded-lg border border-danger-border bg-danger-soft p-4">
          <AlertTriangle
            aria-hidden="true"
            className="mt-0.5 h-5 w-5 shrink-0 text-danger"
          />
          <p className="text-[13px] leading-relaxed text-danger-text">
            Any outstanding dishes or bowls will no longer be tracked once this
            order is deleted.
          </p>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isPending}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={onConfirm}
            disabled={isPending}
          >
            {isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Deleting…
              </>
            ) : (
              "Delete order"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
