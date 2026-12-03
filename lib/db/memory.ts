/**
 * In-memory Postgres (PGlite) for running the site with no database: the wireframe on Vercel,
 * quick local previews. Used automatically when DATABASE_URL is unset.
 *
 * On first use it creates the schema, loads the catalog (no supplier costs, ever) and the
 * Ask Novari library. Everything lives in this server process: data entered on the site
 * disappears when the server restarts, and separate serverless instances don't share it.
 */
import { PGlite } from "@electric-sql/pglite";
import { vector } from "@electric-sql/pglite/vector";
import { drizzle } from "drizzle-orm/pglite";
import seed from "@/data/catalog.seed.json";
import type { Database } from "@/lib/catalog/query";
import type { CatalogSeed } from "@/lib/catalog/types";
import { getEmbeddingProvider } from "@/lib/chat/embeddings";
import { ingestLibrary } from "@/lib/library/ingest";
import { loadLibrary } from "@/lib/library/files";
import { MIGRATIONS } from "./migrations.generated";
import * as schema from "./schema";
import { seedCatalog } from "./seed-catalog";

export function createMemoryDb(): Database {
  const raw = new PGlite({ extensions: { vector } });
  const setupDb = drizzle({ client: raw, schema }) as unknown as Database;
  const ready = (async () => {
    for (const m of MIGRATIONS) await raw.exec(m.replaceAll("--> statement-breakpoint", ""));
    await seedCatalog(setupDb, seed as unknown as CatalogSeed, null);
    await ingestLibrary(setupDb, loadLibrary(), getEmbeddingProvider());
  })();
  ready.catch((e) => console.error("in-memory database setup failed", e));

  // The app's queries wait until setup has finished, so pages never see a half-loaded catalog.
  const gated = {
    query: async (...a: Parameters<PGlite["query"]>) => (await ready, raw.query(...a)),
    exec: async (...a: Parameters<PGlite["exec"]>) => (await ready, raw.exec(...a)),
    transaction: async (...a: Parameters<PGlite["transaction"]>) => (await ready, raw.transaction(...a)),
  };
  return drizzle({ client: gated as unknown as PGlite, schema }) as unknown as Database;
}
