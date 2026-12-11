"use server";

import { db } from "../lib/db";
import { computeStatus } from "../../lib/order-compute";
import { rentalOrders } from "../../db/schema";
import { desc, eq, and, isNull } from "drizzle-orm";
import {
  createOrderSchema,
  importOrderRowSchema,
  returnCheckInSchema,
  deleteOrderSchema,
  type CreateOrderInput,
  type ImportOrderRow,
  type ReturnCheckInInput,
  type DeleteOrderInput,
} from "../../lib/validations";
import * as XLSX from "xlsx";
import { cookies, headers as getRequestHeaders } from "next/headers";
import { getServerSession } from "next-auth";
import { authOptions } from "../auth";

// In-memory rate limiter for mutation actions (per-instance; resets on cold start)
const actionRateLimitStore = new Map<string, { count: number; resetTime: number }>();

const ACTION_RATE_LIMIT_WINDOW_MS = 60 * 1000; // 1 minute
const ACTION_RATE_LIMIT_MAX_REQUESTS = 30; // 30 mutations per minute per IP

function getClientIpFromHeaders(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  const realIp = headers.get("x-real-ip");
  if (forwarded) return forwarded.split(",")[0].trim();
  if (realIp) return realIp.trim();
  return "unknown";
}

function isActionRateLimited(ip: string): { limited: boolean; remaining: number } {
  const now = Date.now();
  const record = actionRateLimitStore.get(ip);

  if (!record || now > record.resetTime) {
    actionRateLimitStore.set(ip, { count: 1, resetTime: now + ACTION_RATE_LIMIT_WINDOW_MS });
    return { limited: false, remaining: ACTION_RATE_LIMIT_MAX_REQUESTS - 1 };
  }

  if (record.count >= ACTION_RATE_LIMIT_MAX_REQUESTS) {
    return { limited: true, remaining: 0 };
  }

  record.count++;
  return { limited: false, remaining: ACTION_RATE_LIMIT_MAX_REQUESTS - record.count };
}

export type RentalOrderView = {
  id: number;
  orderNo: string;
  customerName: string;
  dishQuantity: number;
  bowlQuantity: number;
  orderDate: Date;
  date: Date;
  returnedDate: Date | null;
  dishReturned: number;
  bowlReturned: number;
  advance: string;
  total: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
  dishPending: number;
  bowlPending: number;
  balanceDue: number;
  status: string;
  durationDays: number;
};

// CSRF token validation
async function validateCsrfToken(
  csrfToken: string | null | undefined,
): Promise<boolean> {
  const cookieStore = await cookies();
  const csrfCookie = cookieStore.get("csrf_token")?.value;
  if (!csrfToken || !csrfCookie || csrfToken !== csrfCookie) {
    return false;
  }
  return true;
}

// Authorization check - verify user is authenticated and has required role
async function authorize(requiredRoles: string[] = ["ADMIN", "MANAGER", "STAFF"]) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    throw new Error("Unauthorized: Please sign in");
  }
  if (!requiredRoles.includes(session.user.role)) {
    throw new Error("Forbidden: Insufficient permissions");
  }
  return session.user;
}



export async function getRentalOrders(): Promise<{
  ok: boolean;
  orders: RentalOrderView[];
  error?: string;
}> {
  try {
    await authorize();

    const rows = await db
      .select()
      .from(rentalOrders)
      .where(isNull(rentalOrders.deletedAt))
      .orderBy(desc(rentalOrders.orderDate));

    const orders: RentalOrderView[] = rows.map((row) => {
      const advance = Number(row.advance ?? 0);
      const total = Number(row.total ?? 0);
      const computed = computeStatus({
        returnedDate: row.returnedDate,
        dishQuantity: row.dishQuantity,
        dishReturned: row.dishReturned,
        bowlQuantity: row.bowlQuantity,
        bowlReturned: row.bowlReturned,
        advance,
        total,
        orderDate: row.orderDate,
        date: row.date,
      });

      return {
        id: row.id,
        orderNo: row.orderNo,
        customerName: row.customerName,
        dishQuantity: row.dishQuantity,
        bowlQuantity: row.bowlQuantity,
        orderDate: row.orderDate,
        date: row.date,
        returnedDate: row.returnedDate,
        dishReturned: row.dishReturned,
        bowlReturned: row.bowlReturned,
        advance: row.advance?.toString() ?? "0",
        total: row.total?.toString() ?? "0",
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
        deletedAt: row.deletedAt,
        ...computed,
      };
    });

    return { ok: true, orders };
  } catch (error) {
    return {
      ok: false,
      orders: [],
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

export async function createRentalOrder(
  input: CreateOrderInput & { csrfToken?: string },
): Promise<{ ok: boolean; order?: RentalOrderView; error?: string }> {
  try {
    await authorize();
    if (!(await validateCsrfToken(input.csrfToken))) {
      return { ok: false, error: "Invalid CSRF token" };
    }

    const ip = getClientIpFromHeaders(await getRequestHeaders());
    const rateLimit = isActionRateLimited(ip);
    if (rateLimit.limited) {
      return { ok: false, error: "Too many requests. Please try again later." };
    }

    const parsed = createOrderSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues.map((i) => i.message).join(", "),
      };
    }

    const data = parsed.data;

    // order_no is UNIQUE in the database and soft-deleted rows keep their
    // order number, so the number has to be reconciled before inserting:
    // a live row is a duplicate, a soft-deleted row is restored.
    const existing = await db
      .select()
      .from(rentalOrders)
      .where(eq(rentalOrders.orderNo, data.orderNo))
      .limit(1);

    if (existing.length > 0) {
      const existingOrder = existing[0];
      if (!existingOrder.deletedAt) {
        return { ok: false, error: `Order number ${data.orderNo} already exists` };
      }

      const [restored] = await db
        .update(rentalOrders)
        .set({
          customerName: data.customerName,
          dishQuantity: data.dishQuantity,
          bowlQuantity: data.bowlQuantity,
          orderDate: new Date(data.orderDate),
          date: new Date(data.date),
          returnedDate: null,
          dishReturned: 0,
          bowlReturned: 0,
          advance: data.advance.toString(),
          total: data.total.toString(),
          deletedAt: null,
          updatedAt: new Date(),
        })
        .where(eq(rentalOrders.id, existingOrder.id))
        .returning();

      return { ok: true, order: mapToView(restored) };
    }

    const [order] = await db
      .insert(rentalOrders)
      .values({
        orderNo: data.orderNo,
        customerName: data.customerName,
        dishQuantity: data.dishQuantity,
        bowlQuantity: data.bowlQuantity,
        orderDate: new Date(data.orderDate),
        date: new Date(data.date),
        dishReturned: 0,
        bowlReturned: 0,
        advance: data.advance.toString(),
        total: data.total.toString(),
      })
      .returning();

    return { ok: true, order: mapToView(order) };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

export async function returnCheckIn(
  input: ReturnCheckInInput & { csrfToken?: string },
): Promise<{ ok: boolean; order?: RentalOrderView; error?: string }> {
  try {
    await authorize();
    if (!(await validateCsrfToken(input.csrfToken))) {
      return { ok: false, error: "Invalid CSRF token" };
    }

    const ip = getClientIpFromHeaders(await getRequestHeaders());
    const rateLimit = isActionRateLimited(ip);
    if (rateLimit.limited) {
      return { ok: false, error: "Too many requests. Please try again later." };
    }

    const parsed = returnCheckInSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues.map((i) => i.message).join(", "),
      };
    }

    const { id, dishReturned, bowlReturned, returnedDate } = parsed.data;

    const existing = await db
      .select()
      .from(rentalOrders)
      .where(and(eq(rentalOrders.id, id), isNull(rentalOrders.deletedAt)));

    if (existing.length === 0) {
      return { ok: false, error: "Order not found" };
    }

    const order = existing[0];

    if (dishReturned > order.dishQuantity) {
      return { ok: false, error: "Dish returned cannot exceed dish quantity" };
    }
    if (bowlReturned > order.bowlQuantity) {
      return { ok: false, error: "Bowl returned cannot exceed bowl quantity" };
    }
    const returnedAt = new Date(returnedDate);
    if (returnedAt < order.orderDate) {
      return {
        ok: false,
        error: "Returned date cannot be before the order date",
      };
    }

    const [updated] = await db
      .update(rentalOrders)
      .set({
        dishReturned,
        bowlReturned,
        returnedDate: new Date(returnedDate),
        updatedAt: new Date(),
      })
      .where(eq(rentalOrders.id, id))
      .returning();

    return { ok: true, order: mapToView(updated) };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

export async function deleteRentalOrder(
  input: DeleteOrderInput & { csrfToken?: string },
): Promise<{ ok: boolean; error?: string }> {
  try {
    await authorize(["ADMIN", "MANAGER"]); // Only ADMIN and MANAGER can delete
    if (!(await validateCsrfToken(input.csrfToken))) {
      return { ok: false, error: "Invalid CSRF token" };
    }

    const ip = getClientIpFromHeaders(await getRequestHeaders());
    const rateLimit = isActionRateLimited(ip);
    if (rateLimit.limited) {
      return { ok: false, error: "Too many requests. Please try again later." };
    }

    const parsed = deleteOrderSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues.map((i) => i.message).join(", ") };
    }

    const deleted = await db
      .update(rentalOrders)
      .set({
        deletedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(rentalOrders.id, parsed.data.id))
      .returning({ id: rentalOrders.id });

    if (deleted.length === 0) {
      return { ok: false, error: "Order not found" };
    }

    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

function mapToView(row: {
  id: number;
  orderNo: string;
  customerName: string;
  dishQuantity: number;
  bowlQuantity: number;
  orderDate: Date;
  date: Date;
  returnedDate: Date | null;
  dishReturned: number;
  bowlReturned: number;
  advance: string | number;
  total: string | number;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}): RentalOrderView {
  const advance =
    typeof row.advance === "string" ? Number(row.advance) : row.advance;
  const total =
    typeof row.total === "string" ? Number(row.total) : row.total;
  const computed = computeStatus({
    returnedDate: row.returnedDate,
    dishQuantity: row.dishQuantity,
    dishReturned: row.dishReturned,
    bowlQuantity: row.bowlQuantity,
    bowlReturned: row.bowlReturned,
    advance,
    total,
    orderDate: row.orderDate,
    date: row.date,
  });

  return {
    id: row.id,
    orderNo: row.orderNo,
    customerName: row.customerName,
    dishQuantity: row.dishQuantity,
    bowlQuantity: row.bowlQuantity,
    orderDate: row.orderDate,
    date: row.date,
    returnedDate: row.returnedDate,
    dishReturned: row.dishReturned,
    bowlReturned: row.bowlReturned,
    advance: row.advance?.toString() ?? "0",
    total: row.total?.toString() ?? "0",
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    deletedAt: row.deletedAt,
    ...computed,
  };
}

export async function importExcel(formData: FormData): Promise<{
  ok: boolean;
  imported: number;
  error?: string;
}> {
  try {
    await authorize(["ADMIN", "MANAGER"]);
    const csrfToken = formData.get("csrfToken") as string | null;
    if (!(await validateCsrfToken(csrfToken))) {
      return { ok: false, imported: 0, error: "Invalid CSRF token" };
    }

    const ip = getClientIpFromHeaders(await getRequestHeaders());
    const rateLimit = isActionRateLimited(ip);
    if (rateLimit.limited) {
      return { ok: false, imported: 0, error: "Too many requests. Please try again later." };
    }

    const file = formData.get("file") as File;
    if (!file) {
      return { ok: false, imported: 0, error: "No file uploaded" };
    }

    const bytes = await file.arrayBuffer();
    const workbook = XLSX.read(bytes, { type: "array" });
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const raw = XLSX.utils.sheet_to_json(sheet, { header: 1 });

    if (!raw || raw.length < 2) {
      return { ok: false, imported: 0, error: "Empty or invalid Excel file" };
    }

    const headers = raw[0] as string[];
    const headerMap: Record<string, number> = {};
    headers.forEach((h: string, i: number) => {
      headerMap[String(h).trim()] = i;
    });

    const required = [
      "ORDER NO",
      "CUSTOMER NAME",
      "DISH QUANTITY",
      "BOWL QUANTITY",
      "ORDER DATE",
      "DATE",
      "ADVANCE",
      "TOTAL",
    ];
    for (const col of required) {
      if (headerMap[col] === undefined) {
        return { ok: false, imported: 0, error: `Missing column: ${col}` };
      }
    }

    const errors: string[] = [];
    let imported = 0;

    // Validate every row first so a malformed row never partially commits.
    const parsed: Array<{
      row: ImportOrderRow;
      orderDateParsed: Date;
      eventDateParsed: Date;
      returnedDateParsed: Date | null;
    }> = [];

    for (let i = 1; i < raw.length; i++) {
      const row = (raw[i] ?? []) as unknown[];
      if (!row || row.every((cell) => cell == null || cell === "")) continue;

      const orderNo = String(row[headerMap["ORDER NO"]] ?? "").trim();
      if (!orderNo) continue;

      const dishReturnedCol = headerMap["DISH RETURNED"];
      const bowlReturnedCol = headerMap["BOWL RETURNED"];
      const returnedDateCol = headerMap["RETURNED DATE"];

      const parseExcelDate = (val: unknown): Date | null => {
        if (val == null) return null;
        if (val instanceof Date) return val;
        if (typeof val === "number") {
          return new Date((val - 25569) * 86400 * 1000);
        }
        return new Date(String(val));
      };

      const orderDate = row[headerMap["ORDER DATE"]];
      const eventDate = row[headerMap["DATE"]];
      const orderDateParsed = orderDate ? parseExcelDate(orderDate)! : new Date();
      const eventDateParsed = eventDate
        ? parseExcelDate(eventDate)!
        : orderDateParsed;
      const returnedDateParsed =
        returnedDateCol !== undefined && row[returnedDateCol]
          ? parseExcelDate(row[returnedDateCol])
          : null;

      const parsedRow = importOrderRowSchema.safeParse({
        orderNo,
        customerName: String(row[headerMap["CUSTOMER NAME"]] ?? "").trim(),
        dishQuantity: row[headerMap["DISH QUANTITY"]],
        bowlQuantity: row[headerMap["BOWL QUANTITY"]],
        orderDate: orderDate ? String(orderDate) : undefined,
        date: eventDate ? String(eventDate) : undefined,
        total: row[headerMap["TOTAL"]],
        advance: row[headerMap["ADVANCE"]],
        dishReturned:
          dishReturnedCol !== undefined ? row[dishReturnedCol] : undefined,
        bowlReturned:
          bowlReturnedCol !== undefined ? row[bowlReturnedCol] : undefined,
        returnedDate: returnedDateParsed
          ? returnedDateParsed.toISOString()
          : null,
      });

      if (!parsedRow.success) {
        errors.push(
          "Row " +
            (i + 1) +
            ": " +
            parsedRow.error.issues.map((issue) => issue.message).join(", "),
        );
        continue;
      }

      parsed.push({
        row: parsedRow.data,
        orderDateParsed,
        eventDateParsed,
        returnedDateParsed,
      });
    }

    if (parsed.length === 0 && errors.length === 0) {
      return { ok: false, imported: 0, error: "No valid rows to import" };
    }

    // Write all valid rows in a single transaction.
    await db.transaction(async (tx) => {
      for (const p of parsed) {
        const existing = await tx
          .select()
          .from(rentalOrders)
          .where(eq(rentalOrders.orderNo, p.row.orderNo));

        if (existing.length > 0) {
          await tx
            .update(rentalOrders)
            .set({
              customerName: p.row.customerName,
              dishQuantity: p.row.dishQuantity,
              bowlQuantity: p.row.bowlQuantity,
              orderDate: p.orderDateParsed,
              date: p.eventDateParsed,
              dishReturned: p.row.dishReturned ?? 0,
              bowlReturned: p.row.bowlReturned ?? 0,
              advance: p.row.advance.toString(),
              total: p.row.total.toString(),
              returnedDate: p.returnedDateParsed,
              deletedAt: null,
              updatedAt: new Date(),
            })
            .where(eq(rentalOrders.orderNo, p.row.orderNo));
        } else {
          await tx.insert(rentalOrders).values({
            orderNo: p.row.orderNo,
            customerName: p.row.customerName,
            dishQuantity: p.row.dishQuantity,
            bowlQuantity: p.row.bowlQuantity,
            orderDate: p.orderDateParsed,
            date: p.eventDateParsed,
            dishReturned: p.row.dishReturned ?? 0,
            bowlReturned: p.row.bowlReturned ?? 0,
            advance: p.row.advance.toString(),
            total: p.row.total.toString(),
            returnedDate: p.returnedDateParsed,
          });
        }
        imported++;
      }
    });

    if (errors.length > 0) {
      return {
        ok: false,
        imported,
        error:
          "Imported " +
          imported +
          " row(s) with errors: " +
          errors.slice(0, 5).join("; "),
      };
    }

    return { ok: true, imported };
  } catch (error) {
    return {
      ok: false,
      imported: 0,
      error: error instanceof Error ? error.message : "Import failed",
    };
  }
}

export async function exportExcel(filters?: {
  dateFrom?: string;
  dateTo?: string;
  search?: string;
  statusFilter?: string;
}): Promise<{
  ok: boolean;
  buffer?: string;
  error?: string;
}> {
  try {
    await authorize();

    const ip = getClientIpFromHeaders(await getRequestHeaders());
    const rateLimit = isActionRateLimited(ip);
    if (rateLimit.limited) {
      return { ok: false, error: "Too many requests. Please try again later." };
    }

    const rows = await db
      .select()
      .from(rentalOrders)
      .where(isNull(rentalOrders.deletedAt))
      .orderBy(desc(rentalOrders.orderDate));

    const orders = rows.map((row) => {
      const advance = Number(row.advance ?? 0);
      const total = Number(row.total ?? 0);
      return {
        ...row,
        advance,
        total,
        ...computeStatus({
          returnedDate: row.returnedDate,
          dishQuantity: row.dishQuantity,
          dishReturned: row.dishReturned,
          bowlQuantity: row.bowlQuantity,
          bowlReturned: row.bowlReturned,
          advance,
          total,
          orderDate: row.orderDate,
          date: row.date,
        }),
      };
    });

    const matchesDate = (o: typeof orders[number]) => {
      const d = new Date(o.date);
      if (filters?.dateFrom && d < new Date(filters.dateFrom)) return false;
      if (filters?.dateTo) {
        const endOfDay = new Date(filters.dateTo);
        endOfDay.setHours(23, 59, 59, 999);
        if (d > endOfDay) return false;
      }
      return true;
    };

    const matchesSearch = (o: typeof orders[number]) => {
      if (!filters?.search) return true;
      const s = filters.search.toLowerCase();
      return (
        o.orderNo.toLowerCase().includes(s) ||
        o.customerName.toLowerCase().includes(s)
      );
    };

    let filtered = orders.filter(matchesDate).filter(matchesSearch);
    if (filters?.statusFilter) {
      filtered = filtered.filter((o) => o.status === filters.statusFilter);
    }

    const headers = [
      "ORDER NO",
      "CUSTOMER NAME",
      "DISH QUANTITY",
      "BOWL QUANTITY",
      "ORDER DATE",
      "DATE",
      "RETURNED DATE",
      "DISH RETURNED",
      "BOWL RETURNED",
      "ADVANCE",
      "TOTAL",
      "DISH PENDING",
      "BOWL PENDING",
      "BALANCE DUE",
      "STATUS",
    ];

    const data = filtered.map((o) => [
      o.orderNo,
      o.customerName,
      o.dishQuantity,
      o.bowlQuantity,
      o.orderDate.toISOString(),
      o.date.toISOString(),
      o.returnedDate?.toISOString() ?? "",
      o.dishReturned,
      o.bowlReturned,
      o.advance,
      o.total,
      o.dishPending,
      o.bowlPending,
      o.balanceDue,
      o.status,
    ]);

    const worksheet = XLSX.utils.aoa_to_sheet([headers, ...data]);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Rental Orders");

    const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });
    return { ok: true, buffer: buffer.toString("base64") };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Export failed",
    };
  }
}
