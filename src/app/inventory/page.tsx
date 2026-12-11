"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getInventoryItems,
  createInventoryItem,
  updateInventoryItem,
  deleteInventoryItem,
  searchInventoryItems,
  type InventoryItemInput,
} from "@/actions/inventory";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  AlertTriangle,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { TableSkeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Dialog } from "@/components/ui/dialog";
import {
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface InventoryRow {
  id: number;
  sku: string;
  name: string;
  category: string;
  unit: string;
  totalQty: number;
  availableQty: number;
  reservedQty: number;
  outQty: number;
  damagedQty: number;
  unitPrice: number;
  reorderLevel: number;
  notes: string | null;
  isActive: number;
}

const EMPTY_FORM = {
  sku: "",
  name: "",
  category: "",
  unit: "pcs",
  totalQty: "",
  availableQty: "",
  reservedQty: "",
  outQty: "",
  damagedQty: "",
  unitPrice: "",
  reorderLevel: "10",
  notes: "",
  isActive: 1,
};

export default function InventoryPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [item, setItem] = useState<InventoryRow | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const query = useQuery({
    queryKey: ["inventory", search.trim()],
    queryFn: async () => {
      if (search.trim()) {
        const res = await searchInventoryItems(search);
        if (!res.ok) throw new Error(res.error);
        return res.items;
      }
      const res = await getInventoryItems();
      if (!res.ok) throw new Error(res.error);
      return res.items;
    },
  });

  const resetForm = () => {
    setEditing(false);
    setItem(null);
    setForm(EMPTY_FORM);
  };

  const createMutation = useMutation({
    mutationFn: async (input: InventoryItemInput) => {
      const res = await createInventoryItem(input);
      if (!res.ok) throw new Error(res.error || "Create failed");
      return res.item;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      setOpen(false);
      resetForm();
      toast({ title: "Item created", type: "success" });
    },
    onError: (err: unknown) => {
      toast({
        title: "Create failed",
        description: String(err),
        type: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (input: InventoryItemInput & { id: number }) => {
      const res = await updateInventoryItem(input);
      if (!res.ok) throw new Error(res.error || "Update failed");
      return res.item;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      setOpen(false);
      resetForm();
      toast({ title: "Item updated", type: "success" });
    },
    onError: (err: unknown) => {
      toast({
        title: "Update failed",
        description: String(err),
        type: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await deleteInventoryItem(id);
      if (!res.ok) throw new Error(res.error || "Delete failed");
      return res;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      toast({ title: "Item deleted", type: "success" });
    },
    onError: (err: unknown) => {
      toast({
        title: "Delete failed",
        description: String(err),
        type: "destructive",
      });
    },
  });

  const items = query.data ?? [];
  const isSaving = createMutation.isPending || updateMutation.isPending;

  const handleCreate = () => {
    resetForm();
    setOpen(true);
  };

  const handleEdit = (row: InventoryRow) => {
    setEditing(true);
    setItem(row);
    setForm({
      sku: row.sku || "",
      name: row.name || "",
      category: row.category || "",
      unit: row.unit || "pcs",
      totalQty: String(row.totalQty ?? ""),
      availableQty: String(row.availableQty ?? ""),
      reservedQty: String(row.reservedQty ?? ""),
      outQty: String(row.outQty ?? ""),
      damagedQty: String(row.damagedQty ?? ""),
      unitPrice: String(row.unitPrice ?? ""),
      reorderLevel: String(row.reorderLevel ?? "10"),
      notes: row.notes || "",
      isActive: row.isActive ?? 1,
    });
    setOpen(true);
  };

  const handleDelete = (id: number) => {
    if (window.confirm("Delete this inventory item? This cannot be undone.")) {
      deleteMutation.mutate(id);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const data = {
      ...form,
      totalQty: Number(form.totalQty || 0),
      availableQty: Number(form.availableQty || 0),
      reservedQty: Number(form.reservedQty || 0),
      outQty: Number(form.outQty || 0),
      damagedQty: Number(form.damagedQty || 0),
      unitPrice: Number(form.unitPrice || 0),
      reorderLevel: Number(form.reorderLevel || 0),
      isActive: form.isActive === 1 ? 1 : 0,
    };
    if (editing && item) {
      updateMutation.mutate({ ...data, id: item.id });
    } else {
      createMutation.mutate(data);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Stock control"
        title="Inventory"
        description="Manage dish and bowl SKUs, stock levels, and reorder thresholds."
        actions={
          <Button onClick={handleCreate}>
            <Plus className="mr-2 h-4 w-4" />
            Add item
          </Button>
        }
      />

      <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-card">
        <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="w-full space-y-1.5 sm:max-w-sm">
            <Label
              htmlFor="inventory-search"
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
                id="inventory-search"
                placeholder="SKU, name, or category"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>
          <p className="text-[13px] tabular-nums text-muted">
            {query.isLoading
              ? "Loading stock…"
              : `${items.length} ${items.length === 1 ? "item" : "items"}`}
          </p>
        </div>

        {query.isLoading ? (
          <TableSkeleton rows={6} columns={7} />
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
                    Couldn&apos;t load inventory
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
        ) : items.length === 0 ? (
          <div className="p-4 sm:p-6">
            <EmptyState
              icon={Package}
              title={search.trim() ? "No matching items" : "No inventory yet"}
              description={
                search.trim()
                  ? "No SKUs match this search. Clear it to see the full stock list."
                  : "Add your first dish or bowl SKU to start tracking stock and returns."
              }
              action={
                search.trim() ? (
                  <Button variant="outline" onClick={() => setSearch("")}>
                    Reset search
                  </Button>
                ) : (
                  <Button onClick={handleCreate}>
                    <Plus className="mr-2 h-4 w-4" />
                    Add item
                  </Button>
                )
              }
            />
          </div>
        ) : (
          <Table>
            <TableCaption className="sr-only">
              Inventory items with SKU, name, category, stock quantities, status,
              and actions
            </TableCaption>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead scope="col">SKU</TableHead>
                <TableHead scope="col">Item</TableHead>
                <TableHead scope="col">Category</TableHead>
                <TableHead scope="col" className="text-right">
                  Total
                </TableHead>
                <TableHead scope="col" className="text-right">
                  Available
                </TableHead>
                <TableHead scope="col" className="text-right">
                  Out
                </TableHead>
                <TableHead scope="col" className="text-right">
                  Damaged
                </TableHead>
                <TableHead scope="col">Status</TableHead>
                <TableHead scope="col" className="text-right">
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((row) => (
                <TableRow key={row.id} className="h-[52px]">
                  <TableCell className="font-semibold tabular-nums text-ink">
                    {row.sku}
                  </TableCell>
                  <TableCell>
                    <p className="max-w-[220px] truncate font-medium text-ink">
                      {row.name}
                    </p>
                    <p className="mt-0.5 text-[11px] text-caption">
                      {row.unit} · reorder at {row.reorderLevel}
                    </p>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {row.category}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {row.totalQty}
                  </TableCell>
                  <TableCell className="text-right font-medium tabular-nums text-ink">
                    {row.availableQty}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {row.outQty}
                  </TableCell>
                  <TableCell
                    className={
                      row.damagedQty > 0
                        ? "text-right font-medium tabular-nums text-danger-text"
                        : "text-right tabular-nums text-muted"
                    }
                  >
                    {row.damagedQty}
                  </TableCell>
                  <TableCell>
                    <Badge variant={row.isActive ? "success" : "secondary"}>
                      {row.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEdit(row)}
                        aria-label={`Edit ${row.name}`}
                      >
                        <Pencil className="mr-1.5 h-3.5 w-3.5" />
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-9 w-9 text-muted hover:bg-danger-soft hover:text-danger-text"
                        onClick={() => handleDelete(row.id)}
                        disabled={deleteMutation.isPending}
                        aria-label={`Delete ${row.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!isSaving) setOpen(next);
        }}
      >
        <DialogTrigger asChild>
          <button className="hidden" aria-hidden="true" />
        </DialogTrigger>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit inventory item" : "Add inventory item"}
            </DialogTitle>
            <DialogDescription>
              {editing
                ? "Update the SKU details and current stock counts."
                : "Create a new SKU and record its opening stock."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="grid gap-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="inv-sku">SKU</Label>
                <Input
                  id="inv-sku"
                  value={form.sku}
                  onChange={(e) => setForm({ ...form, sku: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="inv-name">Item name</Label>
                <Input
                  id="inv-name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="inv-category">Category</Label>
                <Input
                  id="inv-category"
                  value={form.category}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value })
                  }
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="inv-unit">Unit</Label>
                <Input
                  id="inv-unit"
                  value={form.unit}
                  onChange={(e) => setForm({ ...form, unit: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="inv-total-qty">Total quantity</Label>
                <Input
                  id="inv-total-qty"
                  type="number"
                  min="0"
                  inputMode="numeric"
                  value={form.totalQty}
                  onChange={(e) =>
                    setForm({ ...form, totalQty: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="inv-available-qty">Available quantity</Label>
                <Input
                  id="inv-available-qty"
                  type="number"
                  min="0"
                  inputMode="numeric"
                  value={form.availableQty}
                  onChange={(e) =>
                    setForm({ ...form, availableQty: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="inv-reserved-qty">Reserved quantity</Label>
                <Input
                  id="inv-reserved-qty"
                  type="number"
                  min="0"
                  inputMode="numeric"
                  value={form.reservedQty}
                  onChange={(e) =>
                    setForm({ ...form, reservedQty: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="inv-out-qty">Out quantity</Label>
                <Input
                  id="inv-out-qty"
                  type="number"
                  min="0"
                  inputMode="numeric"
                  value={form.outQty}
                  onChange={(e) => setForm({ ...form, outQty: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="inv-damaged-qty">Damaged quantity</Label>
                <Input
                  id="inv-damaged-qty"
                  type="number"
                  min="0"
                  inputMode="numeric"
                  value={form.damagedQty}
                  onChange={(e) =>
                    setForm({ ...form, damagedQty: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="inv-unit-price">Unit price (₹)</Label>
                <Input
                  id="inv-unit-price"
                  type="number"
                  step="0.01"
                  min="0"
                  inputMode="decimal"
                  value={form.unitPrice}
                  onChange={(e) =>
                    setForm({ ...form, unitPrice: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="inv-reorder-level">Reorder level</Label>
                <Input
                  id="inv-reorder-level"
                  type="number"
                  min="0"
                  inputMode="numeric"
                  value={form.reorderLevel}
                  onChange={(e) =>
                    setForm({ ...form, reorderLevel: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="inv-notes">Notes</Label>
              <Input
                id="inv-notes"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Optional handling notes"
              />
            </div>

            <div className="flex items-center gap-2.5 rounded-lg border border-border bg-subtle/70 px-4 py-3">
              <input
                id="inv-active"
                type="checkbox"
                className="h-4 w-4 rounded border-border accent-brand"
                checked={form.isActive === 1}
                onChange={(e) =>
                  setForm({ ...form, isActive: e.target.checked ? 1 : 0 })
                }
              />
              <label
                htmlFor="inv-active"
                className="text-[13px] font-medium text-body"
              >
                Item is active and available for rent
              </label>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
                disabled={isSaving}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving ? "Saving…" : editing ? "Save changes" : "Add item"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
