import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { users, rentalOrders } from "@/db/schema";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";

// This endpoint should only be accessible from localhost or with a secret key
const SECRET_KEY = process.env.SETUP_SECRET || "setup-secret-key-2024";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { secret, action } = body;

    // Verify secret
    if (secret !== SECRET_KEY) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (action === "seed-users") {
      const passwordHash = await bcrypt.hash("admin123", 10);

      // Create admin user if not exists
      const existingUser = await db.select().from(users).where(eq(users.email, "admin@jayjalaram.example.in")).limit(1);

      if (!existingUser[0]) {
        await db.insert(users).values({
          name: "Admin",
          email: "admin@jayjalaram.example.in",
          password: passwordHash,
          role: "ADMIN",
        });
        console.log("✓ Created admin user");
      } else {
        console.log("✓ Admin user already exists");
      }

      // Create sample orders if not exist
      const existingOrder = await db.select().from(rentalOrders).limit(1);
      if (!existingOrder[0]) {
        const now = new Date();
        await db.insert(rentalOrders).values([
          {
            orderNo: "ORD-1001",
            customerName: "Patel Catering",
            dishQuantity: 50,
            bowlQuantity: 30,
            orderDate: new Date(now.getTime() - 2 * 86400000),
            date: new Date(now.getTime() - 2 * 86400000),
            dishReturned: 0,
            bowlReturned: 0,
            advance: "5000",
            total: "12000",
          },
        ]);
        console.log("✓ Created sample order");
      }

      return NextResponse.json({ success: true, message: "Database seeded successfully" });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("Setup error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({
    message: "Setup API - Use POST to seed database",
    actions: ["seed-users"],
    secretKey: SECRET_KEY,
    usage: 'POST with { "secret": "<key>", "action": "seed-users" }',
  });
}