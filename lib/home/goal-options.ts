import type { PublicProduct } from "@/lib/catalog/public";
import { formatPrice } from "@/lib/states";

/**
 * Home page goal carousels: real catalog data grouped by category and form. The home page is a
 * goal surface, so cards name the form and category, never a compound; full names live on /shop.
 */
export type GoalOption = {
  key: string;
  title: string;
  category: string;
  categorySlug: string;
  form: string;
  count: number;
  from: string;
  /** States where none of the options in this group are available. */
  restrictedStates: string[];
  href: string;
};

const FORM_PLURAL: Record<string, string> = {
  injection: "Injections",
  sublingual: "Under the tongue",
  tablet: "Tablets",
  capsule: "Capsules",
  oral: "Oral",
  cream: "Creams",
  nasal: "Nasal sprays",
  troche: "Troches",
  patch: "Patches",
};

export function goalOptions(products: PublicProduct[], goal: string): GoalOption[] {
  const groups = new Map<string, PublicProduct[]>();
  for (const p of products) {
    if (p.status !== "active" || !p.goalTags.includes(goal as never)) continue;
    const key = `${p.categorySlug}:${p.form}`;
    groups.set(key, [...(groups.get(key) ?? []), p]);
  }
  return [...groups.entries()]
    .map(([key, items]) => {
      const p = items[0];
      const prices = items.flatMap((x) => x.variants.map((v) => v.price)).filter((x): x is number => x != null);
      return {
        // Primary-goal matches first.
        rank: Math.min(...items.map((x) => x.goalTags.indexOf(goal as never))),
        option: {
          key,
          title: FORM_PLURAL[p.form] ?? p.form,
          category: p.categoryName,
          categorySlug: p.categorySlug,
          form: p.form,
          count: items.length,
          from: prices.length ? `From ${formatPrice(Math.min(...prices))}` : formatPrice(null),
          restrictedStates: items.map((x) => x.restrictedStates).reduce((a, b) => a.filter((s) => b.includes(s))),
          href: `/shop/${p.categorySlug}`,
        },
      };
    })
    .sort((a, b) => a.rank - b.rank || b.option.count - a.option.count)
    .map((x) => x.option);
}
