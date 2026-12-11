"use server";

import { db } from "../lib/db";
import { inventoryItems, type InventoryItem } from "../../db/schema";
import { desc, eq, ilike, isNull, or, and } from "drizzle-orm";
import { z } from "zod";

const inventoryItemSchema = z.object({
  sku: z.string().min(1, "SKU is required").max(50),
  name: z.string().min(1, "Name is required").max(100),
  category: z.string().min(1, "Category is required").max(50),
  unit: z.string().min(1, "Unit is required").max(20).default("pcs"),
  totalQty: z.coerce.number().int().nonnegative().default(0),
  availableQty: z.coerce.number().int().nonnegative().default(0),
  reservedQty: z.coerce.number().int().nonnegative().default(0),
  outQty: z.coerce.number().int().nonnegative().default(0),
  damagedQty: z.coerce.number().int().nonnegative().default(0),
  unitPrice: z.coerce.number().nonnegative().default(0),
  reorderLevel: z.coerce.number().int().nonnegative().default(10),
  notes: z.string().max(500).optional().or(z.literal("")),
  isActive: z.coerce.number().default(1),
});

export type InventoryItemInput = z.infer<typeof inventoryItemSchema>;

export async function getInventoryItems(): Promise<{
  ok: boolean;
  items: InventoryItem[];
  error?: string;
}> {
  try {
    const rows = await db
      .select()
      .from(inventoryItems)
      .where(isNull(inventoryItems.deletedAt))
      .orderBy(desc(inventoryItems.createdAt));

    return { ok: true, items: rows };
  } catch (error) {
    return {
      ok: false,
      items: [],
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

export async function createInventoryItem(
  input: InventoryItemInput,
): Promise<{ ok: boolean; item?: any; error?: string }> {
  try {
    const parsed = inventoryItemSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues.map((i) => i.message).join(", "),
      };
    }

    const existing = await db
      .select()
      .from(inventoryItems)
      .where(eq(inventoryItems.sku, parsed.data.sku))
      .limit(1);

    if (existing.length > 0) {
      return { ok: false, error: "Item with this SKU already exists" };
    }

    const [item] = await db
      .insert(inventoryItems)
      .values(parsed.data as any)
      .returning();

    return { ok: true, item };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

export async function updateInventoryItem(
  input: InventoryItemInput & { id: number },
): Promise<{ ok: boolean; item?: any; error?: string }> {
  try {
    const parsed = inventoryItemSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues.map((i) => i.message).join(", "),
      };
    }

    // The unique index on inventory_items.sku covers soft-deleted rows too, so
    // the conflict check must include them or the update fails with a raw DB
    // error instead of the friendly message.
    const existing = await db
      .select()
      .from(inventoryItems)
      .where(eq(inventoryItems.sku, parsed.data.sku))
      .limit(1);

    if (existing.length > 0 && existing[0].id !== input.id) {
      return { ok: false, error: "Item with this SKU already exists" };
    }

    const [item] = await db
      .update(inventoryItems)
      .set(parsed.data as any)
      .where(eq(inventoryItems.id, input.id))
      .returning();

    if (!item) {
      return { ok: false, error: "Item not found" };
    }

    return { ok: true, item };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

export async function deleteInventoryItem(
  id: number,
): Promise<{ ok: boolean; error?: string }> {
  try {
    await db
      .update(inventoryItems)
      .set({
        deletedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(inventoryItems.id, id));

    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

export async function searchInventoryItems(
  search: string,
): Promise<{ ok: boolean; items: any[]; error?: string }> {
  try {
    const rows = await db
      .select()
      .from(inventoryItems)
      .where(
        and(
          isNull(inventoryItems.deletedAt),
          or(
            ilike(inventoryItems.sku, `%${search}%`),
            ilike(inventoryItems.name, `%${search}%`),
            ilike(inventoryItems.category, `%${search}%`),
          ),
        ),
      )
      .orderBy(desc(inventoryItems.createdAt))
      .limit(50);

    return { ok: true, items: rows };
  } catch (error) {
    return {
      ok: false,
      items: [],
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}