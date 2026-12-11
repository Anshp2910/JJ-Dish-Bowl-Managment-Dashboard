import { z } from "zod";

// The UI uses <input type="datetime-local">, which submits "YYYY-MM-DDTHH:mm"
// (no seconds, no timezone). `local: true` accepts that form while `offset: true`
// keeps full ISO timestamps (e.g. from the Excel export) valid too.
const dateTime = (message: string) =>
  z.string().datetime({ local: true, offset: true, message });

export const createOrderSchema = z.object({
  orderNo: z
    .string()
    .min(1, "Order number is required")
    .max(32, "Order number too long"),
  customerName: z.string().min(1, "Customer name is required").max(100),
  dishQuantity: z.coerce.number().int().nonnegative("Dish quantity must be >= 0"),
  bowlQuantity: z.coerce.number().int().nonnegative("Bowl quantity must be >= 0"),
  orderDate: dateTime("Valid order date required"),
  date: dateTime("Valid event date required"),
  total: z.coerce.number().nonnegative("Total must be >= 0"),
  advance: z.coerce.number().nonnegative("Advance must be >= 0"),
});

export const returnCheckInSchema = z.object({
  id: z.coerce.number().int().positive(),
  dishReturned: z.coerce.number().int().nonnegative(),
  bowlReturned: z.coerce.number().int().nonnegative(),
  returnedDate: dateTime("Valid return date required"),
});

export const deleteOrderSchema = z.object({
  id: z.coerce.number().int().positive(),
});

// Validates one row from an imported Excel workbook. Dates follow the same
// local "YYYY-MM-DDTHH:mm" contract as the create/return forms.
export const importOrderRowSchema = z.object({
  orderNo: z.string().min(1, "Order number is required").max(32),
  customerName: z.string().min(1, "Customer name is required").max(100),
  dishQuantity: z.coerce.number().int().nonnegative("Dish quantity must be >= 0"),
  bowlQuantity: z.coerce.number().int().nonnegative("Bowl quantity must be >= 0"),
  orderDate: z.string().datetime({ local: true, offset: true }).optional(),
  date: z.string().datetime({ local: true, offset: true }).optional(),
  total: z.coerce.number().nonnegative("Total must be >= 0"),
  advance: z.coerce.number().nonnegative("Advance must be >= 0"),
  dishReturned: z.coerce.number().int().nonnegative().optional(),
  bowlReturned: z.coerce.number().int().nonnegative().optional(),
  returnedDate: z.string().datetime({ local: true, offset: true }).optional().nullable(),
});

export type ImportOrderRow = z.infer<typeof importOrderRowSchema>;

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type ReturnCheckInInput = z.infer<typeof returnCheckInSchema>;
export type DeleteOrderInput = z.infer<typeof deleteOrderSchema>;
