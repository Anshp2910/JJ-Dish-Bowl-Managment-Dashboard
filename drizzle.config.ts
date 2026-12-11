import type { Config } from "drizzle-kit";

export default {
  dialect: "postgresql",
  schema: "./db/schema.ts",
  out: "./drizzle",
  dbCredentials: {
    // Read from the environment so credentials never live in the repo.
    url: process.env.DATABASE_URL ?? "",
  },
} as Config;
