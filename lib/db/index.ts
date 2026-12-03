import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import type { Database } from "@/lib/catalog/query";
import { createMemoryDb } from "./memory";
import * as schema from "./schema";

const url = process.env.DATABASE_URL;

// One client per server process, kept on globalThis so dev reloads don't open more.
const g = globalThis as unknown as { __novariDb?: Database };

/**
 * The database. With DATABASE_URL set, real Postgres. Without it, an in-memory Postgres
 * loaded with the catalog and library, so the site runs as a wireframe (data resets on restart).
 */
export function db(): Database {
  if (!g.__novariDb) {
    if (url) {
      g.__novariDb = drizzle(postgres(url, { max: 5 }), { schema });
    } else {
      if (process.env.NODE_ENV === "production" && process.env.NEXT_PHASE !== "phase-production-build") {
        console.warn("DATABASE_URL is not set: using an in-memory database. Data resets when the server restarts.");
      }
      g.__novariDb = createMemoryDb();
    }
  }
  return g.__novariDb;
}
