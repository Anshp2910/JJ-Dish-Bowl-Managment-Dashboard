import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { users, rentalOrders } from "./schema.js";
import bcrypt from "bcryptjs";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

// Load .env files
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
      if ((value.startsWith('"') && value.endsWith('"')) ||
          (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1);
      }
      process.env[key] = value;
    }
  }
}

loadEnvFiles();

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is not set");
  process.exit(1);
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool, { schema: { users, rentalOrders } });

async function main() {
  console.log("Creating user accounts...\n");

  // User accounts to create
  const newUsers = [
    { name: "Admin User", email: "admin@jayjalaram.example.in", password: "admin123", role: "ADMIN" },
    { name: "Staff User", email: "staff@jayjalaram.example.in", password: "staff123", role: "STAFF" },
    { name: "Manager User", email: "manager@jayjalaram.example.in", password: "manager123", role: "MANAGER" },
  ];

  for (const user of newUsers) {
    const passwordHash = await bcrypt.hash(user.password, 10);
    
    try {
      await db.insert(users).values({
        name: user.name,
        email: user.email,
        password: passwordHash,
        role: user.role,
      }).onConflictDoNothing();
      
      console.log(`✓ Created: ${user.email} (Role: ${user.role})`);
    } catch (error) {
      console.error(`✗ Failed: ${user.email}`, error.message);
    }
  }

  console.log("\n✅ All users created successfully!");
  console.log("\nDefault credentials:");
  console.log("  Email: admin@jayjalaram.example.in");
  console.log("  Password: admin123");
  console.log("  Role: ADMIN");

  await pool.end();
}

main().catch(async (err) => {
  console.error("Error:", err);
  await pool.end().catch(() => {});
  process.exit(1);
});