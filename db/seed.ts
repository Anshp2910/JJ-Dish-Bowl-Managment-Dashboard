import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { rentalOrders, users } from "./schema";
import bcrypt from "bcryptjs";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

// Next.js loads .env automatically, but this script runs standalone under tsx.
// Load .env / .env.local here so `npm run seed` works without extra setup.
// Real environment variables always win over file values.
function loadEnvFiles() {
  if (process.env.DATABASE_URL) return;
  for (const file of [".env.local", ".env"]) {
    const path = resolve(process.cwd(), file);
    if (!existsSync(path)) continue;
    for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
      const match = /^\s*([A-Za-z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
      if (!match) continue;
      const key = match[1];
      if (process.env[key]) continue;
      let value = match[2];
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      process.env[key] = value;
    }
  }
}

loadEnvFiles();

if (!process.env.DATABASE_URL) {
  console.error(
    "Seed failed: DATABASE_URL is not set. Add it to .env or export it before running.",
  );
  process.exit(1);
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool, { schema: { rentalOrders, users } });

async function main() {
  const passwordHash = await bcrypt.hash("admin123", 10);

  // Create default admin user
  await db
    .insert(users)
    .values({
      name: "Admin",
      email: "admin@jayjalaram.example.in",
      password: passwordHash,
      role: "ADMIN",
    })
    .onConflictDoNothing();

  // Seed sample rental orders
  const now = new Date();
  const sampleOrders = [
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
    {
      orderNo: "ORD-1002",
      customerName: "Sharma Events",
      dishQuantity: 100,
      bowlQuantity: 75,
      orderDate: new Date(now.getTime() - 5 * 86400000),
      date: new Date(now.getTime() - 5 * 86400000),
      returnedDate: new Date(now.getTime() - 1 * 86400000),
      dishReturned: 100,
      bowlReturned: 75,
      advance: "8000",
      total: "20000",
    },
    {
      orderNo: "ORD-1003",
      customerName: "Desai Weddings",
      dishQuantity: 200,
      bowlQuantity: 150,
      orderDate: new Date(now.getTime() - 1 * 86400000),
      date: new Date(now.getTime() - 1 * 86400000),
      dishReturned: 50,
      bowlReturned: 0,
      advance: "15000",
      total: "45000",
    },
  ];

  for (const order of sampleOrders) {
    await db.insert(rentalOrders).values(order).onConflictDoNothing();
  }

  console.log("Seed completed successfully");
  await pool.end();
}

main().catch(async (err) => {
  console.error("Seed failed:", err);
  await pool.end().catch(() => {});
  process.exit(1);
});
