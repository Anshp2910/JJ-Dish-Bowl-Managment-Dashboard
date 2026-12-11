"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getCustomers,
  createCustomer,
  updateCustomer,
  deleteCustomer,
  searchCustomers,
  type CustomerInput,
} from "@/actions/customers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  AlertTriangle,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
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

interface CustomerRow {
  id: number;
  name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  notes: string | null;
  isActive: number;
}

const EMPTY_FORM = {
  name: "",
  phone: "",
  email: "",
  address: "",
  notes: "",
  isActive: 1,
};

export default function CustomersPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [customer, setCustomer] = useState<CustomerRow | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const query = useQuery({
    queryKey: ["customers", search.trim()],
    queryFn: async () => {
      if (search.trim()) {
        const res = await searchCustomers(search);
        if (!res.ok) throw new Error(res.error);
        return res.customers;
      }
      const res = await getCustomers();
      if (!res.ok) throw new Error(res.error);
      return res.customers;
    },
  });

  const createMutation = useMutation({
    mutationFn: async (input: CustomerInput) => {
      const res = await createCustomer(input);
      if (!res.ok) throw new Error(res.error || "Create failed");
      return res.customer;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      setOpen(false);
      setForm(EMPTY_FORM);
      toast({ title: "Customer created", type: "success" });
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
    mutationFn: async (input: CustomerInput & { id: number }) => {
      const res = await updateCustomer(input);
      if (!res.ok) throw new Error(res.error || "Update failed");
      return res.customer;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      setOpen(false);
      setEditing(false);
      setCustomer(null);
      setForm(EMPTY_FORM);
      toast({ title: "Customer updated", type: "success" });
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
      const res = await deleteCustomer(id);
      if (!res.ok) throw new Error(res.error || "Delete failed");
      return res;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      toast({ title: "Customer deleted", type: "success" });
    },
    onError: (err: unknown) => {
      toast({
        title: "Delete failed",
        description: String(err),
        type: "destructive",
      });
    },
  });

  const customers = query.data ?? [];
  const isSaving = createMutation.isPending || updateMutation.isPending;

  const handleCreate = () => {
    setEditing(false);
    setCustomer(null);
    setForm(EMPTY_FORM);
    setOpen(true);
  };

  const handleEdit = (row: CustomerRow) => {
    setEditing(true);
    setCustomer(row);
    setForm({
      name: row.name || "",
      phone: row.phone || "",
      email: row.email || "",
      address: row.address || "",
      notes: row.notes || "",
      isActive: row.isActive ?? 1,
    });
    setOpen(true);
  };

  const handleDelete = (id: number) => {
    if (window.confirm("Delete this customer? This cannot be undone.")) {
      deleteMutation.mutate(id);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editing && customer) {
      updateMutation.mutate({ ...form, id: customer.id });
    } else {
      createMutation.mutate(form);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Relationships"
        title="Customer directory"
        description="Manage customer records, contact details, and account status."
        actions={
          <Button onClick={handleCreate}>
            <Plus className="mr-2 h-4 w-4" />
            Add customer
          </Button>
        }
      />

      <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-card">
        <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="w-full space-y-1.5 sm:max-w-sm">
            <Label
              htmlFor="customer-search"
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
                id="customer-search"
                placeholder="Name, phone, or email"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>
          <p className="text-[13px] tabular-nums text-muted">
            {query.isLoading
              ? "Loading customers…"
              : `${customers.length} ${
                  customers.length === 1 ? "customer" : "customers"
                }`}
          </p>
        </div>

        {query.isLoading ? (
          <TableSkeleton rows={6} columns={6} />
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
                    Couldn&apos;t load customers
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
        ) : customers.length === 0 ? (
          <div className="p-4 sm:p-6">
            <EmptyState
              icon={Users}
              title={
                search.trim() ? "No matching customers" : "No customers yet"
              }
              description={
                search.trim()
                  ? "No records match this search. Clear it to see the full directory."
                  : "Add your first customer to keep contact details and rental history together."
              }
              action={
                search.trim() ? (
                  <Button variant="outline" onClick={() => setSearch("")}>
                    Reset search
                  </Button>
                ) : (
                  <Button onClick={handleCreate}>
                    <Plus className="mr-2 h-4 w-4" />
                    Add customer
                  </Button>
                )
              }
            />
          </div>
        ) : (
          <Table>
            <TableCaption className="sr-only">
              Customer directory with name, phone, email, address, account
              status, and actions
            </TableCaption>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead scope="col">Customer</TableHead>
                <TableHead scope="col">Phone</TableHead>
                <TableHead scope="col">Email</TableHead>
                <TableHead scope="col">Address</TableHead>
                <TableHead scope="col">Status</TableHead>
                <TableHead scope="col" className="text-right">
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {customers.map((row) => (
                <TableRow key={row.id} className="h-[52px]">
                  <TableCell>
                    <p className="max-w-[220px] truncate font-medium text-ink">
                      {row.name}
                    </p>
                    {row.notes && (
                      <p className="mt-0.5 max-w-[220px] truncate text-[11px] text-caption">
                        {row.notes}
                      </p>
                    )}
                  </TableCell>
                  <TableCell className="whitespace-nowrap tabular-nums">
                    {row.phone || <span className="text-caption">—</span>}
                  </TableCell>
                  <TableCell className="max-w-[220px] truncate">
                    {row.email || <span className="text-caption">—</span>}
                  </TableCell>
                  <TableCell className="max-w-[260px] truncate">
                    {row.address || <span className="text-caption">—</span>}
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
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit customer" : "Create customer"}
            </DialogTitle>
            <DialogDescription>
              {editing
                ? "Update this customer's contact details and status."
                : "Add a new customer to the rental directory."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="grid gap-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="customer-name">Name</Label>
                <Input
                  id="customer-name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="customer-phone">Phone</Label>
                <Input
                  id="customer-phone"
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="customer-email">Email</Label>
                <Input
                  id="customer-email"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="customer-address">Address</Label>
                <Input
                  id="customer-address"
                  value={form.address}
                  onChange={(e) =>
                    setForm({ ...form, address: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="customer-notes">Notes</Label>
              <Input
                id="customer-notes"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Optional notes about this customer"
              />
            </div>

            <div className="flex items-center gap-2.5 rounded-lg border border-border bg-subtle/70 px-4 py-3">
              <input
                id="customer-active"
                type="checkbox"
                className="h-4 w-4 rounded border-border accent-brand"
                checked={form.isActive === 1}
                onChange={(e) =>
                  setForm({ ...form, isActive: e.target.checked ? 1 : 0 })
                }
              />
              <label
                htmlFor="customer-active"
                className="text-[13px] font-medium text-body"
              >
                Customer is active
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
                {isSaving
                  ? "Saving…"
                  : editing
                    ? "Save changes"
                    : "Create customer"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
