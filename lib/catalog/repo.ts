import "server-only";
import { asc, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/db";
import { categories, labPanels, productRequiredLabs, products } from "@/lib/db/schema";
import type { GoalTag } from "./types";
import type { PublicCategory, PublicLabPanel, PublicProduct } from "./public";
import { queryProducts } from "./query";

/*
 * Every query here selects public columns explicitly. Never use `select()` without a column list
 * on variants or lab_panels: that would pull wholesale cost columns into page data.
 */
export async function getCategories(): Promise<PublicCategory[]> {
  "use cache";
  cacheTag("catalog");
  cacheLife("hours");
  const rows = await db()
    .select({ slug: categories.slug, name: categories.name, goalTags: categories.goalTags })
    .from(categories)
    .orderBy(asc(categories.sortOrder));
  return rows.map((r) => ({ ...r, goalTags: r.goalTags as GoalTag[] }));
}

export async function getProducts(): Promise<PublicProduct[]> {
  "use cache";
  cacheTag("catalog");
  cacheLife("hours");
  return queryProducts(db());
}

export async function getProduct(slug: string): Promise<PublicProduct | null> {
  return (await getProducts()).find((p) => p.slug === slug) ?? null;
}

export async function getLabPanels(): Promise<PublicLabPanel[]> {
  "use cache";
  cacheTag("catalog");
  cacheLife("hours");
  const d = db();
  const rows = await d
    .select({
      id: labPanels.id,
      slug: labPanels.slug,
      name: labPanels.name,
      tier: labPanels.tier,
      markers: labPanels.markers,
      requirementNote: labPanels.requirementNote,
      price: labPanels.price,
      priceNyNj: labPanels.priceNyNj,
      collection: labPanels.collection,
      featured: labPanels.featured,
    })
    .from(labPanels)
    .orderBy(asc(labPanels.sortOrder));
  const links = await d
    .select({ labPanelId: productRequiredLabs.labPanelId, slug: products.slug, name: products.name, categorySlug: categories.slug })
    .from(productRequiredLabs)
    .innerJoin(products, eq(productRequiredLabs.productId, products.id))
    .innerJoin(categories, eq(products.categoryId, categories.id));
  return rows.map(({ id, ...r }) => ({
    ...r,
    requiredFor: links.filter((l) => l.labPanelId === id).map(({ labPanelId: _l, ...l }) => l),
  }));
}

export async function getLabPanel(slug: string): Promise<PublicLabPanel | null> {
  return (await getLabPanels()).find((l) => l.slug === slug) ?? null;
}
