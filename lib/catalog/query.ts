/**
 * Uncached catalog queries shared by the app (through repo.ts) and scripts such as the chat eval.
 * Every query selects public columns explicitly. Never use `select()` without a column list
 * on variants or lab_panels: that would pull wholesale cost columns into page data.
 */
import { asc, eq, inArray } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "@/lib/db/schema";
import { categories, labPanels, productRequiredLabs, products, variants } from "@/lib/db/schema";
import type { GoalTag } from "./types";
import type { PublicProduct } from "./public";

export type Database = PostgresJsDatabase<typeof schema>;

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

export async function queryProducts(d: Database): Promise<PublicProduct[]> {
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


/** Rows from `database.execute(sql...)`: an array on postgres-js, `{ rows }` on the in-memory PGlite driver. */
export function executeRows<T>(result: unknown): T[] {
  return Array.isArray(result) ? (result as T[]) : ((result as { rows: T[] }).rows ?? []);
}
