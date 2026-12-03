import "server-only";
import { asc, eq, inArray } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/db";
import { categories, labPanels, productRequiredLabs, products, variants } from "@/lib/db/schema";
import type { GoalTag } from "./types";
import type { PublicCategory, PublicLabPanel, PublicProduct } from "./public";

/*
 * Every query here selects public columns explicitly. Never use `select()` without a column list
 * on variants or lab_panels: that would pull wholesale cost columns into page data.
 */

const productCols = {
  id: products.id,
  slug: products.slug,
  name: products.name,
  summary: products.summary,
  form: products.form,
  supplyNote: products.supplyNote,
  restrictedStates: products.restrictedStates,
  controlled: products.controlled,
  status: products.status,
  goalTags: products.goalTags,
  intakeSku: products.intakeSku,
  categorySlug: categories.slug,
  categoryName: categories.name,
};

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
  const d = db();
  const rows = await d
    .select(productCols)
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .orderBy(asc(categories.sortOrder), asc(products.sortOrder));
  const ids = rows.map((r) => r.id);
  if (!ids.length) return [];
  const vs = await d
    .select({ productId: variants.productId, slug: variants.slug, label: variants.label, price: variants.price })
    .from(variants)
    .where(inArray(variants.productId, ids))
    .orderBy(asc(variants.sortOrder));
  const labs = await d
    .select({
      productId: productRequiredLabs.productId,
      slug: labPanels.slug,
      name: labPanels.name,
      requirementNote: labPanels.requirementNote,
    })
    .from(productRequiredLabs)
    .innerJoin(labPanels, eq(productRequiredLabs.labPanelId, labPanels.id))
    .orderBy(asc(labPanels.sortOrder));

  return rows.map(({ id, ...r }) => ({
    ...r,
    goalTags: r.goalTags as GoalTag[],
    variants: vs.filter((v) => v.productId === id).map(({ productId: _p, ...v }) => v),
    requiredLabs: labs.filter((l) => l.productId === id).map(({ productId: _p, ...l }) => l),
  }));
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
