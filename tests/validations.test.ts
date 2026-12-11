import { describe, it, expect } from "vitest";
import {
  createOrderSchema,
  returnCheckInSchema,
  importOrderRowSchema,
} from "@lib/validations";

describe("datetime validation", () => {
  it("accepts browser datetime-local values without seconds/timezone", () => {
    expect(
      createOrderSchema.safeParse({
        orderNo: "ORD-1",
        customerName: "A",
        dishQuantity: 1,
        bowlQuantity: 1,
        orderDate: "2026-12-08T10:30",
        date: "2026-12-08T10:30",
        total: 100,
        advance: 50,
      }).success,
    ).toBe(true);
  });

  it("accepts full ISO timestamps", () => {
    expect(
      createOrderSchema.safeParse({
        orderNo: "ORD-1",
        customerName: "A",
        dishQuantity: 1,
        bowlQuantity: 1,
        orderDate: "2026-12-08T10:30:00Z",
        date: "2026-12-08T10:30:00Z",
        total: 100,
        advance: 50,
      }).success,
    ).toBe(true);
  });

  it("rejects invalid dates", () => {
    const res = createOrderSchema.safeParse({
      orderNo: "ORD-1",
      customerName: "A",
      dishQuantity: 1,
      bowlQuantity: 1,
      orderDate: "not-a-date",
      date: "2026-12-08T10:30",
      total: 100,
      advance: 50,
    });
    expect(res.success).toBe(false);
  });

  it("rejects negative quantities", () => {
    const res = createOrderSchema.safeParse({
      orderNo: "ORD-1",
      customerName: "A",
      dishQuantity: -1,
      bowlQuantity: 1,
      orderDate: "2026-12-08T10:30",
      date: "2026-12-08T10:30",
      total: 100,
      advance: 50,
    });
    expect(res.success).toBe(false);
  });

  it("accepts zero quantities", () => {
    expect(
      createOrderSchema.safeParse({
        orderNo: "ORD-1",
        customerName: "A",
        dishQuantity: 0,
        bowlQuantity: 0,
        orderDate: "2026-12-08T10:30",
        date: "2026-12-08T10:30",
        total: 0,
        advance: 0,
      }).success,
    ).toBe(true);
  });

  it("requires order number and customer name", () => {
    const noOrder = createOrderSchema.safeParse({
      orderNo: "",
      customerName: "A",
      dishQuantity: 1,
      bowlQuantity: 1,
      orderDate: "2026-12-08T10:30",
      date: "2026-12-08T10:30",
      total: 100,
      advance: 50,
    });
    expect(noOrder.success).toBe(false);

    const noCustomer = createOrderSchema.safeParse({
      orderNo: "ORD-1",
      customerName: "",
      dishQuantity: 1,
      bowlQuantity: 1,
      orderDate: "2026-12-08T10:30",
      date: "2026-12-08T10:30",
      total: 100,
      advance: 50,
    });
    expect(noCustomer.success).toBe(false);
  });
});

describe("return check-in validation", () => {
  it("accepts valid return", () => {
    expect(
      returnCheckInSchema.safeParse({
        id: 1,
        dishReturned: 3,
        bowlReturned: 2,
        returnedDate: "2026-12-08T14:00",
      }).success,
    ).toBe(true);
  });

  it("rejects negative returned quantities", () => {
    const res = returnCheckInSchema.safeParse({
      id: 1,
      dishReturned: -1,
      bowlReturned: 0,
      returnedDate: "2026-12-08T14:00",
    });
    expect(res.success).toBe(false);
  });
});

describe("import row validation", () => {
  it("accepts a complete import row", () => {
    expect(
      importOrderRowSchema.safeParse({
        orderNo: "ORD-1",
        customerName: "A",
        dishQuantity: 10,
        bowlQuantity: 5,
        orderDate: "2026-12-08T10:00",
        date: "2026-12-08T10:00",
        total: 1500,
        advance: 500,
      }).success,
    ).toBe(true);
  });

  it("accepts optional returned fields", () => {
    expect(
      importOrderRowSchema.safeParse({
        orderNo: "ORD-1",
        customerName: "A",
        dishQuantity: 10,
        bowlQuantity: 5,
        total: 1500,
        advance: 500,
      }).success,
    ).toBe(true);
  });

  it("rejects missing order number", () => {
    const res = importOrderRowSchema.safeParse({
      orderNo: "",
      customerName: "A",
      dishQuantity: 10,
      bowlQuantity: 5,
      total: 1500,
      advance: 500,
    });
    expect(res.success).toBe(false);
  });
});
