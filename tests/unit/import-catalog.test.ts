import { describe, expect, it } from "vitest";
import seed from "@/data/catalog.seed.json";
import { checkMarketingCopy, EXCLUDED_FROM_CATALOG } from "@/lib/compliance";
import type { CatalogSeed } from "@/lib/catalog/types";

// The importer's helpers live in the script; import them without running main() side effects.
const { toCents, parseRestrictedStates, cleanLabel } = await import("@/scripts/import-helpers");

const catalog = seed as CatalogSeed;

describe("import helpers", () => {
  it("parses money to cents", () => {
    expect(toCents("$1,234.50")).toBe(123450);
    expect(toCents("$249")).toBe(24900);
    expect(toCents("TBD")).toBeNull();
    expect(toCents("")).toBeNull();
  });

  it("parses Not in: notes", () => {
    expect(parseRestrictedStates("Not in: OH, KY")).toEqual(["OH", "KY"]);
    expect(parseRestrictedStates("Effective cost per month = $128.5\nNot in: AL, LA, WV")).toEqual(["AL", "LA", "WV"]);
    expect(parseRestrictedStates("")).toEqual([]);
  });

  it("strips cost hints from labels", () => {
    expect(cleanLabel("Up to 2 vials x 5 mL (2mg/mL) = $112.5 per vial")).toBe("Up to 2 vials x 5 mL (2mg/mL)");
  });
});

describe("catalog seed", () => {
  it("contains no excluded products", () => {
    const names = catalog.products.map((p) => `${p.name} ${p.slug}`.toLowerCase());
    for (const x of EXCLUDED_FROM_CATALOG) expect(names.filter((n) => n.includes(x))).toEqual([]);
  });

  it("flags every testosterone product as controlled", () => {
    const t = catalog.products.filter((p) => /testosterone/i.test(p.name) || p.slug === "scream-cream");
    expect(t.length).toBeGreaterThan(0);
    expect(t.every((p) => p.controlled)).toBe(true);
  });

  it("variant labels never contain dollar amounts", () => {
    const labels = catalog.products.flatMap((p) => p.variants.map((v) => v.label));
    expect(labels.filter((l) => l.includes("$"))).toEqual([]);
  });

  it("product summaries pass the marketing copy check", () => {
    const bad = catalog.products.filter((p) => checkMarketingCopy(`${p.name} ${p.summary}`).length);
    expect(bad.map((p) => p.slug)).toEqual([]);
  });

  it("every required lab slug resolves", () => {
    const labs = new Set(catalog.labPanels.map((l) => l.slug));
    const missing = catalog.products.flatMap((p) => p.requiredLabPanelSlugs.filter((s) => !labs.has(s)));
    expect(missing).toEqual([]);
  });
});
