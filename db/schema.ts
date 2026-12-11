import {
  pgTable,
  serial,
  text,
  integer,
  numeric,
  timestamp,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";

export const rentalOrders = pgTable(
  "rental_orders",
  {
    id: serial("id").primaryKey(),
    orderNo: text("order_no").notNull().unique(),
    customerName: text("customer_name").notNull(),
    dishQuantity: integer("dish_quantity").notNull().default(0),
    bowlQuantity: integer("bowl_quantity").notNull().default(0),
    orderDate: timestamp("order_date", { withTimezone: true }).notNull(),
    date: timestamp("date", { withTimezone: true }).notNull(),
    returnedDate: timestamp("returned_date", { withTimezone: true }),
    dishReturned: integer("dish_returned").notNull().default(0),
    bowlReturned: integer("bowl_returned").notNull().default(0),
    advance: numeric("advance", { precision: 10, scale: 2 }).notNull().default("0"),
    total: numeric("total", { precision: 10, scale: 2 }).notNull().default("0"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => ({
    orderNoIdx: uniqueIndex("rental_orders_order_no_idx").on(table.orderNo),
    customerIdx: index("rental_orders_customer_idx").on(table.customerName),
    dateIdx: index("rental_orders_date_idx").on(table.date),
  }),
);

export const customers = pgTable(
  "customers",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull().unique(),
    phone: text("phone"),
    email: text("email"),
    address: text("address"),
    notes: text("notes"),
    isActive: integer("is_active").notNull().default(1),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => ({
    nameIdx: uniqueIndex("customers_name_idx").on(table.name),
    activeIdx: index("customers_active_idx").on(table.isActive),
  }),
);

export const inventoryItems = pgTable(
  "inventory_items",
  {
    id: serial("id").primaryKey(),
    sku: text("sku").notNull().unique(),
    name: text("name").notNull(),
    category: text("category").notNull(),
    unit: text("unit").notNull().default("pcs"),
    totalQty: integer("total_qty").notNull().default(0),
    availableQty: integer("available_qty").notNull().default(0),
    reservedQty: integer("reserved_qty").notNull().default(0),
    outQty: integer("out_qty").notNull().default(0),
    damagedQty: integer("damaged_qty").notNull().default(0),
    unitPrice: numeric("unit_price", { precision: 10, scale: 2 }).default("0"),
    reorderLevel: integer("reorder_level").default(10),
    notes: text("notes"),
    isActive: integer("is_active").notNull().default(1),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => ({
    skuIdx: uniqueIndex("inventory_items_sku_idx").on(table.sku),
    categoryIdx: index("inventory_items_category_idx").on(table.category),
    activeIdx: index("inventory_items_active_idx").on(table.isActive),
  }),
);

export const users = pgTable(
  "users",
  {
    id: serial("id").primaryKey(),
    name: text("name"),
    email: text("email").unique().notNull(),
    password: text("password").notNull(),
    role: text("role").notNull().default("STAFF"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    emailIdx: uniqueIndex("users_email_idx").on(table.email),
  }),
);

export type RentalOrder = typeof rentalOrders.$inferSelect;
export type NewRentalOrder = typeof rentalOrders.$inferInsert;

export type Customer = typeof customers.$inferSelect;
export type NewCustomer = typeof customers.$inferInsert;

export type InventoryItem = typeof inventoryItems.$inferSelect;
export type NewInventoryItem = typeof inventoryItems.$inferInsert;

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;

export type RentalOrderView = RentalOrder & {
  dishPending: number;
  bowlPending: number;
  balanceDue: number;
  status: string;
  durationDays: number;
};