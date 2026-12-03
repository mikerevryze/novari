/**
 * Catalog tools the chat model can call. They return public catalog data only (retail prices,
 * availability, required labs). No cost fields exist on PublicProduct.
 */
import { z } from "zod";
import type { PublicProduct } from "@/lib/catalog/public";
import type { GoalTag } from "@/lib/catalog/types";
import { formatPrice, isAvailableIn, isStateCode } from "@/lib/states";

export type ProductCardData = { slug: string; name: string; category: string; href: string; summary: string; available: boolean | null };

export type ChatTool<I = unknown> = {
  name: string;
  description: string;
  schema: z.ZodType<I>;
  run(input: I): Promise<{ result: unknown; cards: ProductCardData[] }>;
};

const GOAL_WORDS: Record<GoalTag, RegExp> = {
  recovery: /\b(recover\w*|injur\w*|tendon|joint|muscle|repair)\b/i,
  sleep: /\b(sleep\w*|insomnia|rest)\b/i,
  energy: /\b(energy|fatigue|tired)\b/i,
  focus: /\b(focus|brain|cognit\w*|memory)\b/i,
  longevity: /\b(longevity|aging|ageing|healthspan)\b/i,
  weight: /\b(weight|fat loss|appetite|glp)\b/i,
  hormones: /\b(hormone\w*|testosterone|trt|hrt|menopaus\w*|estrogen)\b/i,
  sexual_health: /\b(sexual|libido|erectile|ed|desire)\b/i,
  hair: /\b(hair|balding|hairline)\b/i,
};

export function goalsIn(text: string): GoalTag[] {
  return (Object.keys(GOAL_WORDS) as GoalTag[]).filter((g) => GOAL_WORDS[g].test(text));
}

export const productHref = (p: PublicProduct) => `/shop/${p.categorySlug}/${p.slug}`;
const href = productHref;

export function toCard(p: PublicProduct, state: string | null): ProductCardData {
  return {
    slug: p.slug,
    name: p.name,
    category: p.categoryName,
    href: href(p),
    summary: p.summary,
    available: state ? p.status === "active" && isAvailableIn(p.restrictedStates, state) : null,
  };
}

export const searchCatalogInput = z.object({
  query: z.string().min(1).max(200).describe("A goal (e.g. sleep, recovery, weight) or a product name"),
  state: z.string().length(2).optional().describe("Two-letter US state code, if known"),
});

export const getProductInput = z.object({ slug: z.string().min(1).max(100).describe("Product slug from searchCatalog") });

export function catalogTools(loadProducts: () => Promise<PublicProduct[]>, defaultState: string | null) {
  const searchCatalog: ChatTool<z.infer<typeof searchCatalogInput>> = {
    name: "searchCatalog",
    description:
      "Search the Novari catalog by goal or product name. Returns up to 5 options with availability in the visitor's state. Use it when the visitor asks what options exist for a goal or asks about a product by name.",
    schema: searchCatalogInput,
    async run({ query, state }) {
      const st = isStateCode(state?.toUpperCase()) ? state!.toUpperCase() : defaultState;
      const all = (await loadProducts()).filter((p) => p.status !== "out_of_stock");
      const q = query.toLowerCase();
      const byName = all.filter((p) => p.name.toLowerCase().includes(q) || p.slug.includes(q.replace(/\s+/g, "-")));
      const goals = goalsIn(query);
      // Products whose primary goal matches come before ones that only list it as a secondary goal.
      const rank = (p: PublicProduct) => Math.min(...goals.map((g) => (p.goalTags.indexOf(g) + 100) % 100));
      const byGoal = all.filter((p) => p.goalTags.some((g) => goals.includes(g))).sort((a, b) => rank(a) - rank(b));
      const seen = new Set<string>();
      const hits = [...byName, ...byGoal].filter((p) => !seen.has(p.slug) && seen.add(p.slug));
      // Options available in the visitor's state first.
      hits.sort((a, b) => Number(st ? !isAvailableIn(a.restrictedStates, st) : 0) - Number(st ? !isAvailableIn(b.restrictedStates, st) : 0));
      const top = hits.slice(0, 5);
      return {
        cards: top.map((p) => toCard(p, st)),
        result: {
          state: st,
          results: top.map((p) => ({
            slug: p.slug,
            name: p.name,
            category: p.categoryName,
            summary: p.summary,
            form: p.form,
            availableInState: st ? isAvailableIn(p.restrictedStates, st) : "unknown: ask for the visitor's state",
            requiresLabs: p.requiredLabs.length > 0,
            priceFrom: formatPrice(p.variants.map((v) => v.price).filter((x): x is number => x != null).sort((a, b) => a - b)[0] ?? null),
            url: href(p),
          })),
        },
      };
    },
  };

  const getProduct: ChatTool<z.infer<typeof getProductInput>> = {
    name: "getProduct",
    description: "Get public details for one product: form, supply, required labs, states where it is not available, and listed prices.",
    schema: getProductInput,
    async run({ slug }) {
      const p = (await loadProducts()).find((x) => x.slug === slug);
      if (!p) return { cards: [], result: { error: `No product with slug ${slug}` } };
      return {
        cards: [toCard(p, defaultState)],
        result: {
          slug: p.slug,
          name: p.name,
          category: p.categoryName,
          summary: p.summary,
          form: p.form,
          supply: p.supplyNote,
          status: p.status,
          notAvailableIn: p.restrictedStates,
          requiredLabs: p.requiredLabs.map((l) => l.name),
          options: p.variants.map((v) => ({ label: v.label, price: formatPrice(v.price) })),
          url: href(p),
        },
      };
    },
  };

  return [searchCatalog, getProduct] as ChatTool[];
}
