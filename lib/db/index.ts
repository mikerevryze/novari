import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const url = process.env.DATABASE_URL;

// Lazily create a single client so builds without a database still succeed.
let client: ReturnType<typeof postgres> | undefined;

export function db() {
  if (!url) throw new Error("DATABASE_URL is not set");
  client ??= postgres(url, { max: 5 });
  return drizzle(client, { schema });
}
