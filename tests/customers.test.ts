import { describe, it, expect } from "vitest";
import { customerSchema } from "@/actions/customers";

describe("customer validation", () => {
  it("accepts a valid customer", () => {
    expect(
      customerSchema.safeParse({
        name: "Test Customer",
        phone: "1234567890",
        email: "test@example.com",
        address: "123 Test St",
        notes: "Test notes",
        isActive: 1,
      }).success,
    ).toBe(true);
  });

  it("accepts a minimal customer with required name only", () => {
    expect(
      customerSchema.safeParse({
        name: "Test Customer",
        phone: "",
        email: "",
        address: "",
        notes: "",
        isActive: 1,
      }).success,
    ).toBe(true);
  });

  it("rejects customer with empty name", () => {
    const res = customerSchema.safeParse({
      name: "",
      phone: "",
      email: "",
      address: "",
      notes: "",
      isActive: 1,
    });
    expect(res.success).toBe(false);
    expect(res.error?.issues[0].message).toBe("Name is required");
  });

  it("rejects customer name over 100 characters", () => {
    const res = customerSchema.safeParse({
      name: "A".repeat(101),
      phone: "",
      email: "",
      address: "",
      notes: "",
      isActive: 1,
    });
    expect(res.success).toBe(false);
  });

  it("rejects invalid email", () => {
    const res = customerSchema.safeParse({
      name: "Test Customer",
      phone: "",
      email: "not-an-email",
      address: "",
      notes: "",
      isActive: 1,
    });
    expect(res.success).toBe(false);
    expect(res.error?.issues[0].message).toBe("Invalid email");
  });

  it("rejects email over 100 characters", () => {
    const res = customerSchema.safeParse({
      name: "Test Customer",
      phone: "",
      email: "a".repeat(95) + "@example.com",
      address: "",
      notes: "",
      isActive: 1,
    });
    expect(res.success).toBe(false);
  });

  it("rejects phone over 20 characters", () => {
    const res = customerSchema.safeParse({
      name: "Test Customer",
      phone: "0".repeat(21),
      email: "",
      address: "",
      notes: "",
      isActive: 1,
    });
    expect(res.success).toBe(false);
  });

  it("rejects address over 200 characters", () => {
    const res = customerSchema.safeParse({
      name: "Test Customer",
      phone: "",
      email: "",
      address: "A".repeat(201),
      notes: "",
      isActive: 1,
    });
    expect(res.success).toBe(false);
  });

  it("rejects notes over 500 characters", () => {
    const res = customerSchema.safeParse({
      name: "Test Customer",
      phone: "",
      email: "",
      address: "",
      notes: "A".repeat(501),
      isActive: 1,
    });
    expect(res.success).toBe(false);
  });

  it("accepts valid Indian phone number", () => {
    expect(
      customerSchema.safeParse({
        name: "Test Customer",
        phone: "+91 98765 43210",
        email: "test@example.com",
        address: "",
        notes: "",
        isActive: 1,
      }).success,
    ).toBe(true);
  });

  it("accepts empty fields for optional values", () => {
    expect(
      customerSchema.safeParse({
        name: "Test Customer",
        phone: "",
        email: "",
        address: "",
        notes: "",
        isActive: 1,
      }).success,
    ).toBe(true);
  });
});
