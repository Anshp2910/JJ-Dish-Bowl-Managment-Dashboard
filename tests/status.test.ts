import { describe, it, expect } from "vitest";
import { computeStatus } from "@lib/order-compute";

const base = {
  dishQuantity: 10,
  dishReturned: 0,
  bowlQuantity: 5,
  bowlReturned: 0,
  advance: 500,
  total: 1000,
  orderDate: new Date("2026-12-05T10:00:00Z"),
  date: new Date("2026-12-05T10:00:00Z"),
  returnedDate: null as Date | null,
};

describe("computeStatus", () => {
  it("marks active orders with pending items as ACTIVE / OUT", () => {
    const { status, dishPending, bowlPending, balanceDue } =
      computeStatus({ ...base });
    expect(status).toBe("ACTIVE / OUT");
    expect(dishPending).toBe(10);
    expect(bowlPending).toBe(5);
    expect(balanceDue).toBe(500);
  });

  it("marks fully returned unpaid orders as RETURNED (UNPAID)", () => {
    const { status } = computeStatus({
      ...base,
      dishReturned: 10,
      bowlReturned: 5,
      returnedDate: new Date("2026-12-06T10:00:00Z"),
    });
    expect(status).toBe("RETURNED (UNPAID)");
  });

  it("marks fully returned and paid orders as COMPLETED / SETTLED", () => {
    const { status } = computeStatus({
      ...base,
      dishReturned: 10,
      bowlReturned: 5,
      returnedDate: new Date("2026-12-06T10:00:00Z"),
      advance: 1000,
    });
    expect(status).toBe("COMPLETED / SETTLED");
  });

  it("marks partial returns as PARTIAL RETURN", () => {
    const { status } = computeStatus({
      ...base,
      dishReturned: 4,
      bowlReturned: 2,
      returnedDate: new Date("2026-12-06T10:00:00Z"),
    });
    expect(status).toBe("PARTIAL RETURN");
  });

  it("computes duration days", () => {
    const { durationDays } = computeStatus({
      ...base,
      returnedDate: new Date("2026-12-08T10:00:00Z"),
    });
    expect(durationDays).toBe(3);
  });

  it("treats same-day returns as 1 day", () => {
    const { durationDays } = computeStatus({
      ...base,
      orderDate: new Date("2026-12-05T10:00:00Z"),
      returnedDate: new Date("2026-12-05T14:00:00Z"),
    });
    expect(durationDays).toBe(1);
  });

  it("treats identical timestamps as 0 days", () => {
    const ts = new Date("2026-12-05T10:00:00Z");
    const { durationDays } = computeStatus({ ...base, orderDate: ts, returnedDate: ts });
    expect(durationDays).toBe(0);
  });
});
