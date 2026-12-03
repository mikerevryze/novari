import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  checkGoalSurface,
  checkMarketingCopy,
  DISCLAIMERS,
  findBannedTerms,
  findCompoundNames,
} from "@/lib/compliance";
import * as home from "@/lib/copy/home";
import * as site from "@/lib/copy/site";
import { categoryCopy, labMeta, labsCopy, productMeta, shopCopy } from "@/lib/copy/catalog";
import seed from "@/data/catalog.seed.json";

const root = path.resolve(__dirname, "../..");

function walk(dir: string, exts = [".ts", ".tsx", ".md", ".mdx", ".json"]): string[] {
  let out: string[] = [];
  let entries: string[] = [];
  try {
    entries = readdirSync(dir);
  } catch {
    return out;
  }
  for (const name of entries) {
    const p = path.join(dir, name);
    if (statSync(p).isDirectory()) out = out.concat(walk(p, exts));
    else if (exts.includes(path.extname(p))) out.push(p);
  }
  return out;
}

/** Collects every string leaf in an object, so copy modules can be scanned as text. */
function strings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(strings);
  if (value && typeof value === "object") return Object.values(value).flatMap(strings);
  return [];
}

const fmt = (file: string, v: { match: string }[]) => `${path.relative(root, file)}: ${v.map((x) => x.match).join(", ")}`;

describe("compliance word lists", () => {
  it("flags banned terms and variants", () => {
    expect(findBannedTerms("This will cure you").length).toBe(1);
    expect(findBannedTerms("Results guaranteed, risk-free").length).toBe(2);
    expect(findBannedTerms("No prescription needed!").length).toBe(1);
    expect(findBannedTerms("It is FDA-approved").length).toBe(1);
    expect(findBannedTerms("a new treatment").length).toBe(1);
  });

  it("does not flag look-alike words", () => {
    expect(findBannedTerms("healthy habits, secure checkout, health")).toEqual([]);
  });

  it("allows the mandated disclaimer wording", () => {
    for (const d of Object.values(DISCLAIMERS)) expect(findBannedTerms(d)).toEqual([]);
  });

  it("flags compound names, including names with symbols", () => {
    expect(findCompoundNames("Try NAD+ today").length).toBe(1);
    expect(findCompoundNames("BPC-157 and Semaglutide").length).toBe(2);
    expect(findCompoundNames("We read a hcgx report")).toEqual([]);
  });
});

describe("marketing copy passes compliance", () => {
  it("site and home copy modules have no banned terms or compound names", () => {
    const text = [...strings(site), ...strings(home)].join("\n");
    expect(checkGoalSurface(text)).toEqual([]);
  });

  it("no source file under app/, components/, lib/copy/ or content/ uses a banned term", () => {
    const files = [
      ...walk(path.join(root, "app")),
      ...walk(path.join(root, "components")),
      ...walk(path.join(root, "lib/copy")),
      ...walk(path.join(root, "content")),
    ];
    const failures = files
      .map((f) => ({ f, v: checkMarketingCopy(readFileSync(f, "utf8")) }))
      .filter((x) => x.v.length)
      .map((x) => fmt(x.f, x.v));
    expect(failures).toEqual([]);
  });

  it("goal surfaces (home page, layout metadata, /start/*) contain no compound names", () => {
    const files = [
      path.join(root, "app/page.tsx"),
      path.join(root, "app/layout.tsx"),
      ...walk(path.join(root, "app/start")),
    ];
    const failures = files
      .map((f) => ({ f, v: findCompoundNames(readFileSync(f, "utf8")) }))
      .filter((x) => x.v.length)
      .map((x) => fmt(x.f, x.v));
    expect(failures).toEqual([]);
  });
});

describe("catalog titles and meta use goal language", () => {
  it("shop, category, product and lab meta contain no compound names or banned terms", () => {
    const metas = [
      shopCopy.title, shopCopy.description, labsCopy.title, labsCopy.description,
      ...Object.values(categoryCopy).flatMap((c) => [c.title, c.description]),
      ...seed.categories.flatMap((c) => Object.values(productMeta(c.slug))),
      ...(["required", "optional", "advanced", "at_home"] as const).flatMap((t) => Object.values(labMeta(t))),
    ];
    expect(checkGoalSurface(metas.join("\n"))).toEqual([]);
  });

  it("category names contain no compound names", () => {
    expect(findCompoundNames(seed.categories.map((c) => c.name).join("\n"))).toEqual([]);
  });

  it("catalog page metadata comes only from lib/copy/catalog (never product names)", () => {
    for (const f of ["app/shop/[category]/[slug]/page.tsx", "app/labs/[slug]/page.tsx"]) {
      const src = readFileSync(path.join(root, f), "utf8");
      const meta = src.slice(src.indexOf("generateMetadata"), src.indexOf("export default"));
      expect(meta).not.toMatch(/\.name\b/);
    }
  });
});
