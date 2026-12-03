/**
 * Reads both supplier workbooks and writes data/catalog.seed.json.
 *
 *   npx tsx scripts/import-catalog.ts            # write the seed file and print a summary
 *   npx tsx scripts/import-catalog.ts --dry-run  # print the summary only
 *
 * Sources, in order of preference:
 *   data/supplier-a.xlsx and data/supplier-b.xlsx  (exported from Google Sheets)
 *   data/raw/*.json                                (row snapshots of the same sheets)
 *
 * Prices: supplier A "Example Client Price", supplier B "Pricing". Edit data/catalog.seed.json to change them.
 * Wholesale costs go to data/costs.json, which is gitignored and never sent to the client.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { CONTROLLED_SUBSTANCES, EXCLUDED_FROM_CATALOG } from "../lib/compliance";
import type { CatalogSeed, CostsFile, SeedLabPanel, SeedProduct, SeedSupplierOffer } from "../lib/catalog/types";

type WorkVariant = { slug: string; label: string; price: number | null; supplierCost: number | null };
type WorkProduct = Omit<SeedProduct, "variants"> & { variants: WorkVariant[]; alternates: SeedSupplierOffer[] };
type WorkLab = SeedLabPanel & { supplierCost: number | null; supplierCostNyNj: number | null };
import { cleanLabel, parseRestrictedStates, toCents } from "./import-helpers";
import { CATEGORIES, FEATURED_TASSO_PANELS, PRODUCT_RULES, type ARow, type BRow } from "./catalog-map";

type Rows = string[][];
const DATA = path.resolve(__dirname, "../data");

// ---------- reading ----------

async function readXlsx(file: string): Promise<Record<string, Rows>> {
  const ExcelJS = (await import("exceljs")).default;
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(file);
  const out: Record<string, Rows> = {};
  wb.eachSheet((ws) => {
    const rows: Rows = [];
    ws.eachRow({ includeEmpty: true }, (row, n) => {
      const vals = (row.values as unknown[]).slice(1).map((v) => cellText(v));
      rows[n - 1] = vals;
    });
    out[ws.name] = Array.from(rows, (r) => r ?? []);
  });
  return out;
}

function cellText(v: unknown): string {
  if (v == null) return "";
  if (typeof v === "object") {
    const o = v as { text?: string; result?: unknown; richText?: { text: string }[] };
    if (o.richText) return o.richText.map((t) => t.text).join("");
    if (o.text != null) return String(o.text);
    if (o.result != null) return String(o.result);
  }
  return String(v);
}

async function loadSheets() {
  const aX = path.join(DATA, "supplier-a.xlsx");
  const bX = path.join(DATA, "supplier-b.xlsx");
  const json = (f: string): Rows => JSON.parse(readFileSync(path.join(DATA, "raw", f), "utf8"));
  if (existsSync(aX) && existsSync(bX)) {
    const a = await readXlsx(aX);
    const b = await readXlsx(bX);
    const pick = (book: Record<string, Rows>, ...names: string[]) => {
      for (const n of names) if (book[n]) return book[n];
      throw new Error(`Missing sheet: ${names.join(" or ")}`);
    };
    return {
      source: "xlsx",
      aProducts: pick(a, "Products with Sample Pricing", "Products"),
      aLabs: pick(a, "Labs with Sample Pricing", "Labs"),
      bMain: pick(b, "Main Products"),
      bTrt: pick(b, "TRT / HRT Products"),
      bTasso: pick(b, "Tasso Labs Pricing"),
    };
  }
  return {
    source: "data/raw/*.json",
    aProducts: json("supplier-a.products.json"),
    aLabs: json("supplier-a.labs.json"),
    bMain: json("supplier-b.main.json"),
    bTrt: json("supplier-b.trt.json"),
    bTasso: json("supplier-b.tasso.json"),
  };
}

// ---------- parsing helpers ----------

const slugify = (s: string) =>
  s.toLowerCase().replace(/['’]/g, "").replace(/\+/g, "plus").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const cell = (r: string[] | undefined, i: number) => (r?.[i] ?? "").toString().trim();
const isBlank = (r: string[] | undefined) => !r || r.every((c) => !String(c ?? "").trim());

type Skip = { source: string; row: string; reason: string };

// ---------- supplier A products ----------

function parseAProducts(rows: Rows, skipped: Skip[]) {
  const out: (ARow & { key: string; section: string })[] = [];
  let section = "";
  const header = rows.findIndex((r) => cell(r, 1) === "Product" && cell(r, 2) === "Form");
  for (const r of rows.slice(header + 1)) {
    if (isBlank(r)) continue;
    const name = cell(r, 1);
    const filled = r.filter((c) => String(c ?? "").trim()).length;
    // Section headers are a single upper-case cell, e.g. "GLP-1 SEMAGLUTIDE".
    if (filled === 1 && name && name === name.toUpperCase()) {
      section = name;
      continue;
    }
    if (!cell(r, 2)) {
      skipped.push({ source: "A products", row: name.slice(0, 60), reason: "note row" });
      continue;
    }
    out.push({
      key: name,
      section,
      product: name,
      form: cell(r, 2),
      qty: cell(r, 3),
      supplierCost: toCents(cell(r, 7)),
      price: toCents(cell(r, 9)),
      notes: cell(r, 11),
      flag: cell(r, 0),
    });
  }
  // Disambiguate duplicate names by section (e.g. testosterone cypionate for men and for women).
  const counts = new Map<string, number>();
  out.forEach((r) => counts.set(r.product, (counts.get(r.product) ?? 0) + 1));
  for (const r of out) {
    if ((counts.get(r.product) ?? 0) > 1) r.key = `${r.product}#${/WOMEN/.test(r.section) ? "women" : "men"}`;
  }
  return out;
}

// ---------- supplier B products ----------

function parseB(rows: Rows, sheet: "main" | "trt", skipped: Skip[]): BRow[] {
  const out: BRow[] = [];
  let section = "";
  for (const r of rows) {
    if (isBlank(r)) continue;
    const filled = r.filter((c) => String(c ?? "").trim()).length;
    const c0 = cell(r, 0);
    if (c0 === "Category") continue; // header row
    if (filled === 1) {
      if (c0.length > 80) skipped.push({ source: `B ${sheet}`, row: c0.slice(0, 60), reason: "footer note" });
      else section = c0;
      continue;
    }
    if (sheet === "main") {
      out.push({
        sheet, section, category: c0, step: cell(r, 1), dose: cell(r, 2), medication: cell(r, 3), type: cell(r, 4),
        strength: cell(r, 5), size: cell(r, 6), supplierCost: toCents(cell(r, 7)), price: toCents(cell(r, 8)),
      });
    } else {
      if (!c0) {
        skipped.push({ source: "B trt", row: cell(r, 2), reason: "lab pricing row, not a product" });
        continue;
      }
      out.push({
        sheet, section, category: c0, step: cell(r, 1), dose: "", medication: cell(r, 2), type: cell(r, 3),
        strength: cell(r, 4), size: cell(r, 5), supplierCost: toCents(cell(r, 6)), price: toCents(cell(r, 7)),
      });
    }
  }
  return out;
}

// ---------- labs ----------

function parseALabs(rows: Rows): WorkLab[] {
  const panels: WorkLab[] = [];
  let tier: SeedLabPanel["tier"] | null = null;
  let current: WorkLab | null = null;
  let sectionLabel = "";
  const tierFor: Record<string, SeedLabPanel["tier"]> = {
    "COMPREHENSIVE PANELS": "optional", "REQUIRED PANELS": "required", "OPTIONAL PANELS": "optional", "ADVANCED PANELS": "advanced",
  };
  for (const r of rows) {
    const label = cell(r, 1);
    if (isBlank(r)) { current = null; continue; }
    if (tierFor[label]) { tier = tierFor[label]; sectionLabel = label; current = null; continue; }
    if (!tier || label.startsWith("*") || label.startsWith("NY/NJ")) { current = null; continue; }
    const hasPrice = !!cell(r, 2);
    if (hasPrice) {
      const m = label.match(/^(.*?)\s*\((.*)\)\s*$/);
      const name = (m ? m[1] : label).replace("Maintenace", "Maintenance").trim();
      current = {
        slug: slugify(name), name, tier, markers: [], requirementNote: m ? capitalize(m[2]) : null,
        price: toCents(cell(r, 4)), priceNyNj: toCents(cell(r, 8)),
        supplierCost: toCents(cell(r, 2)), supplierCostNyNj: toCents(cell(r, 6)),
        collection: "lab_visit", featured: sectionLabel === "COMPREHENSIVE PANELS", requiredForProductSlugs: [],
      };
      panels.push(current);
      continue;
    }
    if (!current) continue;
    if (label.startsWith("Includes the following")) continue;
    // Comprehensive panels list markers as one comma-separated line.
    if (label.includes(",")) current.markers.push(...label.replace(/, and more\.?$/, "").split(/,\s*/).map((s) => s.trim()).filter(Boolean));
    else current.markers.push(label);
  }
  return panels;
}

function parseTasso(rows: Rows): WorkLab[] {
  const out: WorkLab[] = [];
  for (const r of rows) {
    const n = Number(cell(r, 0));
    if (!Number.isInteger(n) || n <= 0) continue;
    const [first, ...rest] = cell(r, 1).split("\n").map((s) => s.trim()).filter(Boolean);
    const name = `${first}${rest.length ? ` (${rest.join(" ").toLowerCase()})` : ""}`.replace(/\s+/g, " ");
    out.push({
      slug: `at-home-${slugify(first)}-${n}`,
      name: `At-home ${first}`,
      tier: "at_home",
      markers: cell(r, 2).split("\n").map((s) => s.trim()).filter(Boolean),
      requirementNote: name === first ? null : name,
      price: toCents(cell(r, 8)),
      priceNyNj: null,
      supplierCost: toCents(cell(r, 7)),
      supplierCostNyNj: null,
      collection: "at_home_kit",
      featured: FEATURED_TASSO_PANELS.includes(n),
      requiredForProductSlugs: [],
    });
  }
  return out;
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// ---------- build ----------

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  const sheets = await loadSheets();
  const skipped: Skip[] = [];

  const aRows = parseAProducts(sheets.aProducts, skipped);
  const bRows = [...parseB(sheets.bMain, "main", skipped), ...parseB(sheets.bTrt, "trt", skipped)];

  const excluded = (s: string) => EXCLUDED_FROM_CATALOG.some((x) => s.toLowerCase().includes(x));
  const usedA = new Set<ARow>();
  const usedB = new Set<BRow>();
  for (const r of aRows) if (excluded(r.product)) { usedA.add(r); skipped.push({ source: "A products", row: r.product, reason: "excluded by compliance rule" }); }
  for (const r of bRows) if (excluded(r.medication)) { usedB.add(r); skipped.push({ source: `B ${r.sheet}`, row: r.medication, reason: "excluded by compliance rule" }); }

  const products: WorkProduct[] = [];
  const warnings: string[] = [];

  for (const rule of PRODUCT_RULES) {
    const aMatches = (rule.a ?? []).flatMap((spec) => {
      const rows = aRows.filter((r) => r.key === spec.name && !usedA.has(r));
      if (!rows.length) warnings.push(`${rule.slug}: no supplier A row named "${spec.name}"`);
      return rows.map((row) => ({ row, spec }));
    });
    const bMatches = rule.b ? bRows.filter((r) => !usedB.has(r) && rule.b!.match(r)) : [];
    if (rule.b && !bMatches.length) warnings.push(`${rule.slug}: no supplier B rows matched`);
    aMatches.forEach(({ row }) => usedA.add(row));
    bMatches.forEach((r) => usedB.add(r));

    if (!aMatches.length && !bMatches.length) {
      warnings.push(`${rule.slug}: skipped, no rows in either sheet`);
      continue;
    }

    const supplier = aMatches.length ? "a" : "b";
    let variants: WorkVariant[];
    let alternates: SeedSupplierOffer[] = [];
    let restrictedStates: string[] = [];

    if (supplier === "a") {
      variants = aMatches
        .filter(({ row }) => row.qty.toUpperCase() !== "COMING SOON" && row.form)
        .filter(({ row }) => row.price != null || row.supplierCost != null)
        .map(({ row, spec }) => {
          const label = cleanLabel([spec.label, row.qty].filter(Boolean).join(" · "));
          return { slug: slugify(label) || "standard", label, price: row.price, supplierCost: row.supplierCost };
        });
      restrictedStates = [...new Set(aMatches.flatMap(({ row }) => parseRestrictedStates(row.notes)))].sort();
      alternates = bMatches.map((r) => ({ supplier: "b", label: cleanLabel(rule.b!.label(r)), supplierCost: r.supplierCost, supplierPrice: r.price }));
    } else {
      variants = bMatches.map((r) => {
        const label = cleanLabel(rule.b!.label(r));
        return { slug: slugify(label), label, price: r.price, supplierCost: r.supplierCost };
      });
    }

    // Collapse exact-duplicate variant labels (e.g. three identical testosterone cream rows) by keeping the first.
    const seen = new Set<string>();
    variants = variants.filter((v) => (seen.has(v.slug) ? false : (seen.add(v.slug), true)));

    const status = rule.status ?? (aMatches.some(({ row }) => /out of stock/i.test(row.product)) ? "out_of_stock" : "active");
    const controlled =
      rule.controlled ?? CONTROLLED_SUBSTANCES.some((c) => rule.name.toLowerCase().includes(c));

    products.push({
      slug: rule.slug,
      name: rule.name,
      categorySlug: rule.category,
      summary: rule.summary,
      form: rule.form,
      supplyNote: rule.supplyNote ?? (supplier === "a" ? "4-week supply" : null),
      restrictedStates,
      requiredLabPanelSlugs: rule.requiredLabs ?? [],
      controlled,
      needsRename: rule.needsRename ?? false,
      status,
      goalTags: rule.goalTags,
      supplier,
      intakeSku: rule.slug,
      variants,
      alternates,
    });
  }

  for (const r of aRows) if (!usedA.has(r)) skipped.push({ source: "A products", row: r.product, reason: "no catalog map entry" });
  for (const r of bRows) if (!usedB.has(r)) skipped.push({ source: `B ${r.sheet}`, row: `${r.dose || r.step} / ${r.medication}`.trim(), reason: "no catalog map entry" });

  // Labs
  const labPanels = [...parseALabs(sheets.aLabs), ...parseTasso(sheets.bTasso)];
  const labSlugs = new Set(labPanels.map((l) => l.slug));
  for (const p of products) {
    for (const s of p.requiredLabPanelSlugs) {
      const lab = labPanels.find((l) => l.slug === s);
      if (!lab) warnings.push(`${p.slug}: required lab "${s}" not found`);
      else lab.requiredForProductSlugs.push(p.slug);
    }
  }
  if (labSlugs.size !== labPanels.length) warnings.push("duplicate lab panel slugs");

  const generatedAt = new Date().toISOString();
  const seed: CatalogSeed = {
    generatedAt,
    categories: CATEGORIES,
    products: products.map(({ alternates: _a, variants, ...p }) => ({
      ...p,
      variants: variants.map(({ supplierCost: _c, ...v }) => v),
    })),
    labPanels: labPanels.map(({ supplierCost: _c, supplierCostNyNj: _n, ...l }) => l),
  };
  const costs: CostsFile = {
    generatedAt,
    variants: Object.fromEntries(products.flatMap((p) => p.variants.map((v) => [`${p.slug}/${v.slug}`, v.supplierCost]))),
    offers: Object.fromEntries(products.filter((p) => p.alternates.length).map((p) => [p.slug, p.alternates])),
    labs: Object.fromEntries(labPanels.map((l) => [l.slug, { supplierCost: l.supplierCost, supplierCostNyNj: l.supplierCostNyNj }])),
  };

  // ---------- summary ----------
  console.log(`\nSource: ${sheets.source}\n`);
  console.log("Category                 Products  Variants");
  for (const c of CATEGORIES) {
    const ps = products.filter((p) => p.categorySlug === c.slug);
    console.log(`${c.name.padEnd(25)}${String(ps.length).padStart(8)}${String(ps.reduce((n, p) => n + p.variants.length, 0)).padStart(10)}`);
  }
  const variantCount = products.reduce((n, p) => n + p.variants.length, 0);
  console.log(`${"TOTAL".padEnd(25)}${String(products.length).padStart(8)}${String(variantCount).padStart(10)}`);
  console.log(`\nBy supplier: A ${products.filter((p) => p.supplier === "a").length}, B ${products.filter((p) => p.supplier === "b").length}; with B alternates: ${products.filter((p) => p.alternates.length).length}`);
  console.log(`Controlled: ${products.filter((p) => p.controlled).map((p) => p.slug).join(", ")}`);
  console.log(`Needs rename: ${products.filter((p) => p.needsRename).length}`);
  console.log(`State-restricted: ${products.filter((p) => p.restrictedStates.length).length}`);
  console.log(`Not active: ${products.filter((p) => p.status !== "active").map((p) => `${p.slug} (${p.status})`).join(", ")}`);
  console.log(`Variants with no price ([PRICE]): ${products.flatMap((p) => p.variants.filter((v) => v.price == null).map((v) => `${p.slug} ${v.label}`)).join("; ") || "none"}`);

  console.log("\nLab panels");
  for (const t of ["required", "optional", "advanced", "at_home"] as const) {
    const ls = labPanels.filter((l) => l.tier === t);
    console.log(`  ${t.padEnd(14)}${String(ls.length).padStart(3)}  (${ls.filter((l) => l.featured).length} featured)`);
  }
  console.log(`  no retail price: ${labPanels.filter((l) => l.price == null).length}`);

  console.log(`\nSkipped (${skipped.length})`);
  for (const s of skipped) console.log(`  [${s.source}] ${s.row} — ${s.reason}`);
  if (warnings.length) {
    console.log(`\nWarnings (${warnings.length})`);
    for (const w of warnings) console.log(`  ${w}`);
  }

  if (!dryRun) {
    writeFileSync(path.join(DATA, "catalog.seed.json"), JSON.stringify(seed, null, 2) + "\n");
    writeFileSync(path.join(DATA, "costs.json"), JSON.stringify(costs, null, 2) + "\n");
    console.log("\nWrote data/catalog.seed.json (retail, committed) and data/costs.json (wholesale, gitignored)");
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
