"use server";

import { db } from "../lib/db";
import { customers } from "../../db/schema";
import { desc, eq, ilike, isNull, and, or } from "drizzle-orm";
import { z } from "zod";
import { getServerSession } from "next-auth";
import { authOptions } from "../auth";

export const customerSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  phone: z.string().max(20).optional().or(z.literal("")),
  email: z.string().email("Invalid email").max(100).optional().or(z.literal("")),
  address: z.string().max(200).optional().or(z.literal("")),
  notes: z.string().max(500).optional().or(z.literal("")),
  isActive: z.coerce.number().default(1),
});

// Authorization check
async function authorize() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    throw new Error("Unauthorized: Please sign in");
  }
  if (!["ADMIN", "MANAGER", "STAFF"].includes(session.user.role)) {
    throw new Error("Forbidden: Insufficient permissions");
  }
  return session.user;
}

export type CustomerView = {
  id: number;
  name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  notes: string | null;
  isActive: number;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
};

export type CustomerInput = z.infer<typeof customerSchema>;

export async function getCustomers(): Promise<{
  ok: boolean;
  customers: CustomerView[];
  error?: string;
}> {
  try {
    await authorize();

    const rows = await db
      .select()
      .from(customers)
      .where(isNull(customers.deletedAt))
      .orderBy(desc(customers.createdAt));

    const customerList: CustomerView[] = rows.map((row) => ({
      id: row.id,
      name: row.name,
      phone: row.phone,
      email: row.email,
      address: row.address,
      notes: row.notes,
      isActive: row.isActive,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      deletedAt: row.deletedAt,
    }));

    return { ok: true, customers: customerList };
  } catch (error) {
    return {
      ok: false,
      customers: [],
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

export async function createCustomer(
  input: CustomerInput,
): Promise<{ ok: boolean; customer?: CustomerView; error?: string }> {
  try {
    await authorize();

    const parsed = customerSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues.map((i) => i.message).join(", "),
      };
    }

    // Ignore soft-deleted rows when checking for duplicate names
    const existing = await db
      .select()
      .from(customers)
      .where(and(eq(customers.name, parsed.data.name), isNull(customers.deletedAt)))
      .limit(1);

    if (existing.length > 0) {
      return { ok: false, error: "Customer with this name already exists" };
    }

    const [customer] = await db
      .insert(customers)
      .values({
        name: parsed.data.name,
        phone: parsed.data.phone || null,
        email: parsed.data.email || null,
        address: parsed.data.address || null,
        notes: parsed.data.notes || null,
        isActive: parsed.data.isActive,
      })
      .returning();

    return { ok: true, customer: mapToView(customer) };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

export async function updateCustomer(
  input: CustomerInput & { id: number },
): Promise<{ ok: boolean; customer?: CustomerView; error?: string }> {
  try {
    await authorize();

    const parsed = customerSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues.map((i) => i.message).join(", "),
      };
    }

    // Check for duplicate names, excluding soft-deleted rows and the current customer
    const existing = await db
      .select()
      .from(customers)
      .where(and(eq(customers.name, parsed.data.name), isNull(customers.deletedAt)))
      .limit(1);

    if (existing.length > 0 && existing[0].id !== input.id) {
      return { ok: false, error: "Customer with this name already exists" };
    }

    const [customer] = await db
      .update(customers)
      .set({
        name: parsed.data.name,
        phone: parsed.data.phone || null,
        email: parsed.data.email || null,
        address: parsed.data.address || null,
        notes: parsed.data.notes || null,
        isActive: parsed.data.isActive,
        updatedAt: new Date(),
      })
      .where(eq(customers.id, input.id))
      .returning();

    if (!customer) {
      return { ok: false, error: "Customer not found" };
    }

    return { ok: true, customer: mapToView(customer) };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

export async function deleteCustomer(
  id: number,
): Promise<{ ok: boolean; error?: string }> {
  try {
    await authorize();

    await db
      .update(customers)
      .set({
        deletedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(customers.id, id));

    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

export async function searchCustomers(
  search: string,
): Promise<{ ok: boolean; customers: CustomerView[]; error?: string }> {
  try {
    await authorize();

    // Validate and sanitize search input
    if (!search || typeof search !== "string" || search.trim().length === 0) {
      return { ok: false, customers: [], error: "Search query is required" };
    }

    const sanitizedSearch = search.trim().slice(0, 100);

    const rows = await db
      .select()
      .from(customers)
      .where(
        and(
          isNull(customers.deletedAt),
          or(
            ilike(customers.name, `%${sanitizedSearch}%`),
            ilike(customers.phone, `%${sanitizedSearch}%`),
            ilike(customers.email, `%${sanitizedSearch}%`),
          ),
        ),
      )
      .orderBy(desc(customers.createdAt))
      .limit(50);

    const customerList: CustomerView[] = rows.map((row) => ({
      id: row.id,
      name: row.name,
      phone: row.phone,
      email: row.email,
      address: row.address,
      notes: row.notes,
      isActive: row.isActive,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      deletedAt: row.deletedAt,
    }));

    return { ok: true, customers: customerList };
  } catch (error) {
    return {
      ok: false,
      customers: [],
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

function mapToView(row: {
  id: number;
  name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  notes: string | null;
  isActive: number;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}): CustomerView {
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    email: row.email,
    address: row.address,
    notes: row.notes,
    isActive: row.isActive,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    deletedAt: row.deletedAt,
  };
}
