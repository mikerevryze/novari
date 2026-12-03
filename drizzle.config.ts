import { defineConfig } from "drizzle-kit";

// Load .env.local for local runs; hosted environments set DATABASE_URL directly.
try {
  process.loadEnvFile(".env.local");
} catch {}

export default defineConfig({
  schema: "./lib/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url: process.env.DATABASE_URL ?? "" },
});
