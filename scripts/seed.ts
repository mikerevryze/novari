/**
 * Loads data/catalog.seed.json (and data/costs.json if present) into Postgres.
 * Replaces all catalog rows each run, so the JSON files are the source of truth.
 *
 *   npm run db:seed
 *   tsx scripts/seed.ts --if-empty   (deploys: only seeds a fresh database, so member
 *                                     protocol items keep their product links)
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import type { CatalogSeed, CostsFile } from "../lib/catalog/types";
import * as s from "../lib/db/schema";
import { seedCatalog } from "../lib/db/seed-catalog";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const data = path.resolve(__dirname, "../data");
  const seed: CatalogSeed = JSON.parse(readFileSync(path.join(data, "catalog.seed.json"), "utf8"));
  const costsPath = path.join(data, "costs.json");
  const costs: CostsFile | null = existsSync(costsPath) ? JSON.parse(readFileSync(costsPath, "utf8")) : null;

  const client = postgres(url, { max: 1 });
  const db = drizzle(client, { schema: s });

  if (process.argv.includes("--if-empty")) {
    const [existing] = await db.select({ id: s.products.id }).from(s.products).limit(1);
    if (existing) {
      console.log("Catalog already seeded; skipping (run npm run db:seed to replace it).");
      await client.end();
      return;
    }
  }

  await seedCatalog(db, seed, costs);

  const [{ n: productCount }] = await client`select count(*)::int as n from products`;
  const [{ n: variantCount }] = await client`select count(*)::int as n from variants`;
  const [{ n: labCount }] = await client`select count(*)::int as n from lab_panels`;
  console.log(`Seeded ${productCount} products, ${variantCount} variants, ${labCount} lab panels${costs ? " (with costs)" : " (no costs.json found, costs left empty)"}`);
  await client.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
