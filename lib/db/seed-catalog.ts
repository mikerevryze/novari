/**
 * Replaces the catalog with data/catalog.seed.json (plus supplier costs when given).
 * Shared by scripts/seed.ts and the in-memory database used when DATABASE_URL is unset.
 */
import type { Database } from "@/lib/catalog/query";
import type { CatalogSeed, CostsFile } from "@/lib/catalog/types";
import * as s from "@/lib/db/schema";

export async function seedCatalog(db: Database, seed: CatalogSeed, costs: CostsFile | null) {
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
}
