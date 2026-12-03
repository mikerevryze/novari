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

  await db.transaction(async (tx) => {
    await tx.delete(s.productRequiredLabs);
    await tx.delete(s.supplierOffers);
    await tx.delete(s.variants);
    await tx.delete(s.products);
    await tx.delete(s.categories);
    await tx.delete(s.labPanels);

    const cats = await tx.insert(s.categories).values(seed.categories).returning();
    const catId = new Map(cats.map((c) => [c.slug, c.id]));

    const labs = await tx
      .insert(s.labPanels)
      .values(
        seed.labPanels.map(({ requiredForProductSlugs: _r, ...l }, i) => ({
          ...l,
          supplierCost: costs?.labs[l.slug]?.supplierCost ?? null,
          supplierCostNyNj: costs?.labs[l.slug]?.supplierCostNyNj ?? null,
          sortOrder: i,
        })),
      )
      .returning({ id: s.labPanels.id, slug: s.labPanels.slug });
    const labId = new Map(labs.map((l) => [l.slug, l.id]));

    for (const [i, p] of seed.products.entries()) {
      const { variants, requiredLabPanelSlugs, categorySlug, ...rest } = p;
      const categoryId = catId.get(categorySlug);
      if (!categoryId) throw new Error(`Unknown category ${categorySlug} for ${p.slug}`);
      const [row] = await tx.insert(s.products).values({ ...rest, categoryId, sortOrder: i }).returning({ id: s.products.id });
      if (variants.length) {
        await tx.insert(s.variants).values(
          variants.map((v, j) => ({ ...v, productId: row.id, sortOrder: j, supplierCost: costs?.variants[`${p.slug}/${v.slug}`] ?? null })),
        );
      }
      const offers = costs?.offers[p.slug] ?? [];
      if (offers.length) await tx.insert(s.supplierOffers).values(offers.map((o) => ({ ...o, productId: row.id })));
      for (const slug of requiredLabPanelSlugs) {
        const id = labId.get(slug);
        if (!id) throw new Error(`Unknown lab ${slug} for ${p.slug}`);
        await tx.insert(s.productRequiredLabs).values({ productId: row.id, labPanelId: id });
      }
    }
    await tx.insert(s.seedRuns).values({ seedGeneratedAt: seed.generatedAt, withCosts: !!costs });
  });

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
