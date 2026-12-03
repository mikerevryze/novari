/**
 * The catalog map: how rows in the two supplier sheets become Novari categories, products and variants.
 *
 * The sheets are formatted for humans, so instead of guessing, every product is declared here with
 * matchers for its supplier A rows (by exact product name) and supplier B rows (by predicate).
 * The importer reports any row that no entry claims, so new sheet rows never disappear silently.
 *
 * Rules (from the build brief):
 *  - Supplier A rows win. If A carries a product, B's matching rows are attached as alternate costs.
 *  - Rows that are the same drug at different strengths or counts collapse into one product with variants.
 */
import type { Form, GoalTag, ProductStatus, SeedCategory } from "../lib/catalog/types";

export type ARow = {
  product: string;
  form: string;
  qty: string;
  supplierCost: number | null;
  price: number | null;
  notes: string;
  flag: string;
};

export type BRow = {
  sheet: "main" | "trt";
  section: string;
  category: string;
  step: string;
  dose: string;
  medication: string;
  type: string;
  strength: string;
  size: string;
  supplierCost: number | null;
  price: number | null;
};

export type ProductRule = {
  slug: string;
  name: string;
  category: string;
  form: Form;
  goalTags: GoalTag[];
  summary: string;
  supplyNote?: string;
  status?: ProductStatus;
  needsRename?: boolean;
  controlled?: boolean;
  requiredLabs?: string[];
  /** Supplier A rows by exact product name, with the variant label prefix for each. */
  a?: { name: string; label?: string }[];
  /** Supplier B rows. If A rows exist, these become alternate costs instead of variants. */
  b?: { match: (r: BRow) => boolean; label: (r: BRow) => string };
};

export const CATEGORIES: SeedCategory[] = [
  { slug: "weight", name: "Weight", goalTags: ["weight"], sortOrder: 1 },
  { slug: "recovery", name: "Recovery and repair", goalTags: ["recovery"], sortOrder: 2 },
  { slug: "growth-hormone", name: "Growth hormone support", goalTags: ["recovery", "longevity"], sortOrder: 3 },
  { slug: "energy-longevity", name: "Energy and longevity", goalTags: ["energy", "longevity"], sortOrder: 4 },
  { slug: "focus-sleep", name: "Focus and sleep", goalTags: ["focus", "sleep"], sortOrder: 5 },
  { slug: "sexual-health", name: "Sexual health", goalTags: ["sexual_health"], sortOrder: 6 },
  { slug: "hair", name: "Hair", goalTags: ["hair"], sortOrder: 7 },
  { slug: "mens-hormones", name: "Men's hormones", goalTags: ["hormones"], sortOrder: 8 },
  { slug: "womens-hormones", name: "Women's hormones", goalTags: ["hormones"], sortOrder: 9 },
];

const lc = (s: string) => s.trim().toLowerCase();
const med = (...names: string[]) => (r: BRow) => names.map(lc).includes(lc(r.medication));
const medStarts = (prefix: string) => (r: BRow) => lc(r.medication).startsWith(lc(prefix));
const doseIs = (name: string) => (r: BRow) => lc(r.dose) === lc(name);
const and = (...fs: ((r: BRow) => boolean)[]) => (r: BRow) => fs.every((f) => f(r));
const count = (r: BRow) => `${r.size.replace(/\s*units?/i, "")} count`;
const stepLabel = (r: BRow) => `${r.step.replace(/\s*\/\s*Micro Dose/i, " (microdose)")} · ${r.dose.toLowerCase()}`;
const strengthSize = (r: BRow) => [r.strength, r.size].filter(Boolean).join(" · ");

const GLP1_LABS = ["glp-1-panel"];
const MENS_TRT_LABS = ["mens-trt-initial-panel", "mens-trt-maintenance-panel"];
const WOMENS_TRT_LABS = ["womens-trt-initial-panel", "womens-trt-maintenance-panel"];

const glp1 = (drug: "Semaglutide" | "Tirzepatide"): ProductRule[] => {
  const s = drug.toLowerCase();
  const base = { category: "weight", goalTags: ["weight"] as GoalTag[], requiredLabs: GLP1_LABS };
  return [
    {
      ...base, slug: `${s}-sublingual-microdose`, name: `${drug} sublingual microdose`, form: "sublingual",
      summary: `A lower-dose ${s} drop taken under the tongue.`,
      supplyNote: "4-week supply", a: [{ name: `${drug} Sublingual Microdose` }],
    },
    {
      ...base, slug: `${s}-sublingual`, name: `${drug} sublingual`, form: "sublingual",
      summary: `${drug} taken as a drop under the tongue.`,
      supplyNote: "4-week supply", a: [{ name: `${drug} Sublingual` }],
    },
    {
      ...base, slug: `${s}-injectable-microdose`, name: `${drug} injectable microdose`, form: "injection",
      summary: `A lower-dose weekly ${s} injection.`,
      supplyNote: "4-week supply",
      a: [
        { name: `${drug} Injectable Microdose with B12`, label: "With B12" },
        { name: `${drug} Injectable Microdose with Glycine`, label: "With glycine" },
      ],
    },
    {
      ...base, slug: `${s}-injectable`, name: `${drug} injectable`, form: "injection",
      summary: `A weekly ${s} injection. Your provider sets the dose and adjusts it over time.`,
      supplyNote: "4-week supply",
      a: [
        { name: `${drug} Injectable with B12`, label: "With B12" },
        { name: `${drug} Injectable with Glycine`, label: "With glycine" },
      ],
      b: { match: med(`${drug}/Cyanocobalamin`), label: stepLabel },
    },
    {
      ...base, slug: `${s}-daily-odt`, name: `${drug} daily tablet`, form: "tablet",
      summary: `A daily ${s} tablet that dissolves in the mouth.`,
      supplyNote: "30 tablets",
      b: { match: medStarts(`${drug} `), label: (r) => r.dose.replace(/Daily/i, "daily") },
    },
  ];
};

export const PRODUCT_RULES: ProductRule[] = [
  // 1. Weight
  ...glp1("Semaglutide"),
  ...glp1("Tirzepatide"),

  // 2. Recovery and repair
  {
    slug: "bpc-157-injection", name: "BPC-157 injection", category: "recovery", form: "injection", goalTags: ["recovery"],
    summary: "A peptide studied for its role in tissue repair, taken as an injection.",
    a: [{ name: "BPC-157 Injection" }], b: { match: med("BPC-157"), label: strengthSize },
  },
  {
    slug: "bpc-157-oral", name: "BPC-157 oral", category: "recovery", form: "tablet", goalTags: ["recovery"],
    summary: "BPC-157 in tablet form.", a: [{ name: "BPC-157 Oral" }],
  },
  {
    slug: "tb-500", name: "TB-500", category: "recovery", form: "injection", goalTags: ["recovery"],
    summary: "A peptide studied for its role in recovery after training.",
    a: [{ name: "TB-500 Injection" }], b: { match: med("TB-500"), label: strengthSize },
  },
  {
    slug: "wolverine", name: "Wolverine (BPC-157 + TB-500)", category: "recovery", form: "injection", goalTags: ["recovery"],
    summary: "BPC-157 and TB-500 combined in one vial.", needsRename: true,
    a: [{ name: "Wolverine: BPC-157 + TB-500" }], b: { match: med("Wolverine"), label: strengthSize },
  },
  {
    slug: "glow", name: "GLOW (BPC-157 + TB-500 + GHK-Cu)", category: "recovery", form: "injection", goalTags: ["recovery"],
    summary: "BPC-157, TB-500 and GHK-Cu combined in one vial.", needsRename: true,
    a: [{ name: "GLOW: BPC-157 + TB-500 + GHK-Cu" }],
  },
  {
    slug: "klow", name: "KLOW (BPC-157 + TB-500 + GHK-Cu + KPV)", category: "recovery", form: "injection", goalTags: ["recovery"],
    summary: "BPC-157, TB-500, GHK-Cu and KPV combined in one vial.", needsRename: true,
    a: [{ name: "KLOW: BPC-157 + TB-500 + GHK-Cu + KPV" }], b: { match: med("Klow"), label: strengthSize },
  },
  {
    slug: "ghk-cu-injection", name: "GHK-Cu injection", category: "recovery", form: "injection", goalTags: ["recovery", "longevity"],
    summary: "A copper peptide studied for skin and tissue support.",
    a: [{ name: "GHK-Cu Injection" }], b: { match: med("GHK-Cu"), label: strengthSize },
  },
  {
    slug: "ghk-cu-cream", name: "GHK-Cu cream", category: "recovery", form: "cream", goalTags: ["recovery", "longevity"],
    summary: "GHK-Cu in a topical cream.",
    a: [{ name: "GHK-Cu Topical Cream" }], b: { match: med("GHK-Cu (30 Grams) 1.5%"), label: () => "1.5% · 30 g" },
  },
  {
    slug: "kpv-oral", name: "KPV oral", category: "recovery", form: "tablet", goalTags: ["recovery"],
    summary: "A short peptide studied for gut and skin support, in tablet form.", a: [{ name: "KPV Oral" }],
  },
  {
    slug: "ll-37", name: "LL-37", category: "recovery", form: "injection", goalTags: ["recovery"],
    summary: "A peptide studied for its role in the immune system.", b: { match: med("LL-37"), label: strengthSize },
  },
  {
    slug: "thymosin-alpha-1", name: "Thymosin Alpha-1", category: "recovery", form: "injection", goalTags: ["recovery", "longevity"],
    summary: "A peptide studied for its role in immune function.",
    a: [{ name: "Thymosin Alpha-1" }], b: { match: med("Thymosin Alpha-1"), label: strengthSize },
  },

  // 3. Growth hormone support
  {
    slug: "sermorelin", name: "Sermorelin", category: "growth-hormone", form: "injection", goalTags: ["recovery", "longevity", "sleep"],
    summary: "A peptide that signals your body to release its own growth hormone.",
    a: [{ name: "Sermorelin Injection" }], b: { match: med("Sermorelin"), label: strengthSize },
  },
  {
    slug: "cjc-1295-ipamorelin", name: "CJC-1295 + ipamorelin", category: "growth-hormone", form: "injection", goalTags: ["recovery", "longevity", "sleep"],
    summary: "Two growth hormone releasing peptides combined in one vial.",
    a: [{ name: "CJC-1295 + Ipamorelin Stack" }], b: { match: med("CJC-1295/Ipamorelin"), label: strengthSize },
  },
  {
    slug: "tesamorelin", name: "Tesamorelin", category: "growth-hormone", form: "injection", goalTags: ["recovery", "weight"],
    summary: "A growth hormone releasing peptide.",
    a: [{ name: "Tesamorelin" }], b: { match: med("Tesamorelin"), label: strengthSize },
  },
  {
    slug: "igf-1-lr3", name: "IGF-1 LR3", category: "growth-hormone", form: "injection", goalTags: ["recovery"],
    summary: "A longer-acting form of IGF-1.", b: { match: med("IGF-LR3"), label: strengthSize },
  },

  // 4. Energy and longevity
  {
    slug: "nad-injection", name: "NAD+ injection", category: "energy-longevity", form: "injection", goalTags: ["energy", "longevity"],
    summary: "NAD+ is a coenzyme found in every cell and studied for its role in cellular energy.",
    a: [{ name: "NAD+ Injection" }], b: { match: and(med("NAD+"), (r) => r.type === "Injectable"), label: strengthSize },
  },
  {
    slug: "nad-nasal-spray", name: "NAD+ nasal spray", category: "energy-longevity", form: "nasal", goalTags: ["energy", "longevity"],
    summary: "NAD+ as a nasal spray.", b: { match: and(med("NAD+"), (r) => r.type === "Nasal Spray"), label: strengthSize },
  },
  {
    slug: "mots-c", name: "MOTS-C", category: "energy-longevity", form: "injection", goalTags: ["energy", "longevity", "weight"],
    summary: "A mitochondrial peptide studied for its role in metabolism.",
    a: [{ name: "MOTS-C Injection" }], b: { match: med("MOTS-C"), label: strengthSize },
  },
  {
    slug: "ss-31", name: "SS-31", category: "energy-longevity", form: "injection", goalTags: ["energy", "longevity"],
    summary: "A peptide studied for its role in mitochondrial function.", a: [{ name: "SS-31" }],
  },
  {
    slug: "epithalon", name: "Epithalon", category: "energy-longevity", form: "injection", goalTags: ["longevity", "sleep"],
    summary: "A peptide studied in longevity research.", supplyNote: "10-day cycle every 4 months",
    a: [{ name: "Epithalon Injection" }], b: { match: med("Epithalon(Epitalon)"), label: strengthSize },
  },
  {
    slug: "glutathione", name: "Glutathione", category: "energy-longevity", form: "injection", goalTags: ["energy", "longevity"],
    summary: "An antioxidant your body makes on its own, here as an injection.",
    a: [{ name: "Glutathione Injection" }], b: { match: med("Glutathione"), label: strengthSize },
  },
  {
    slug: "lipo-b", name: "Lipo-B / Lipo-Mino", category: "energy-longevity", form: "injection", goalTags: ["energy", "weight"],
    summary: "A blend of B12 and amino acids as an injection.", a: [{ name: "Lipo-B / Lipo-Mino Injection" }],
  },
  {
    slug: "mic-b12", name: "MIC B12", category: "energy-longevity", form: "injection", goalTags: ["energy", "weight"],
    summary: "Methionine, inositol, choline and B12 in one injection.", b: { match: med("MIC B12"), label: strengthSize },
  },
  {
    slug: "low-dose-naltrexone", name: "Low dose naltrexone", category: "energy-longevity", form: "capsule", goalTags: ["longevity", "recovery"],
    summary: "Naltrexone at a fraction of its usual dose, taken daily.",
    a: [{ name: "Low Dose Naltrexone" }], b: { match: med("1.5mg Capsule"), label: (r) => `${r.strength} · ${r.size} count` },
  },

  // 5. Focus and sleep
  {
    slug: "semax-nasal-spray", name: "Semax nasal spray", category: "focus-sleep", form: "nasal", goalTags: ["focus", "energy"],
    summary: "A peptide studied for focus and mental clarity, as a nasal spray.", a: [{ name: "Semax Nasal Spray" }],
  },
  {
    slug: "semax-selank", name: "Semax + Selank", category: "focus-sleep", form: "injection", goalTags: ["focus", "sleep"],
    summary: "Two peptides studied for focus and calm, combined in one vial.",
    a: [{ name: "Semax + Selank Stack" }], b: { match: med("Semax / Selank"), label: strengthSize },
  },
  {
    slug: "pinealon-pe-22-28-selank", name: "Pinealon / PE-22-28 / Selank", category: "focus-sleep", form: "injection", goalTags: ["focus", "sleep"],
    summary: "Three peptides studied for focus and mood, combined in one vial.", needsRename: true,
    b: { match: med("Pinealon/PE22-28/Selank"), label: strengthSize },
  },
  {
    slug: "dsip", name: "DSIP", category: "focus-sleep", form: "injection", goalTags: ["sleep"],
    summary: "Delta sleep-inducing peptide, studied for sleep quality.", b: { match: med("DSIP"), label: strengthSize },
  },
  {
    slug: "sleepe", name: "SleepE", category: "focus-sleep", form: "tablet", goalTags: ["sleep"],
    summary: "A chewable tablet with ramelteon and magnesium L-threonate.", needsRename: true,
    b: { match: doseIs("SleepE"), label: count },
  },
  {
    slug: "knockout", name: "Knockout", category: "focus-sleep", form: "tablet", goalTags: ["sleep"],
    summary: "A nightly tablet with doxylamine, trazodone and melatonin.", needsRename: true,
    b: { match: doseIs("Knockout"), label: count },
  },

  // 6. Sexual health
  {
    slug: "pt-141", name: "PT-141", category: "sexual-health", form: "injection", goalTags: ["sexual_health"],
    summary: "A peptide studied for libido in men and women.",
    a: [{ name: "PT-141 Injection" }], b: { match: med("PT-141"), label: strengthSize },
  },
  {
    slug: "sildenafil", name: "Sildenafil", category: "sexual-health", form: "tablet", goalTags: ["sexual_health"],
    summary: "Sildenafil 25 mg as a tablet that dissolves in the mouth, taken as needed.",
    b: { match: and(doseIs("Sildenafil"), med("Sildenafil 25mg")), label: count },
  },
  {
    slug: "tadalafil", name: "Tadalafil", category: "sexual-health", form: "tablet", goalTags: ["sexual_health"],
    summary: "Tadalafil 10 mg as a tablet that dissolves in the mouth, taken as needed.",
    b: { match: and(doseIs("Tadalafil"), med("Tadalafil 10mg")), label: count },
  },
  ...(
    [
      ["epic-chew", "Epic Chew", "Epic Chew (CHEWABLE TABLET)", "A daily chewable tablet with tadalafil and vardenafil."],
      ["red-pill", "Red Pill", "Red Pill", "Tadalafil with pycnogenol in a rapid-dissolve tablet."],
      ["overdrive", "Overdrive", "Overdrive", "Tadalafil, bremelanotide and pycnogenol in a rapid-dissolve tablet."],
      ["drive", "Drive", "Drive", "Sildenafil with pycnogenol in a rapid-dissolve tablet."],
      ["drive-plus", "Drive Plus", "Drive Plus", "Sildenafil, bremelanotide and pycnogenol in a rapid-dissolve tablet."],
      ["mach-1", "Mach 1", "Mach 1", "Tadalafil and sildenafil in one rapid-dissolve tablet."],
      ["ignite-4", "Ignite 4", "Ignite 4", "Tadalafil, sildenafil and apomorphine in a rapid-dissolve tablet."],
      ["epiq-quad", "Epiq Quad", "Epiq Quad", "Sildenafil, tadalafil, vardenafil and apomorphine in a rapid-dissolve tablet."],
    ] as const
  ).map(([slug, name, sheetName, summary]): ProductRule => ({
    slug, name, category: "sexual-health", form: "tablet", goalTags: ["sexual_health"], summary, needsRename: true,
    b: { match: doseIs(sheetName), label: count },
  })),
  {
    slug: "tri", name: "Tri", category: "sexual-health", form: "troche", goalTags: ["sexual_health"],
    summary: "Apomorphine, sildenafil and tadalafil in a dissolving troche.", needsRename: true,
    b: {
      match: (r) => lc(r.dose).startsWith("tri ("),
      label: (r) => `${r.medication.replace(/[()]/g, "").replace(/\s*RDT\s*/i, "").replace(/Apomorphine |Sildenafil |Tadalafil /g, "")} · ${r.size} count`,
    },
  },
  {
    slug: "lust", name: "Lust", category: "sexual-health", form: "tablet", goalTags: ["sexual_health"],
    summary: "Flibanserin, oxytocin and tyrosine in a rapid-dissolve tablet for women.", needsRename: true,
    b: { match: doseIs("Lust"), label: count },
  },

  // 7. Hair
  ...(
    [
      ["lush-lox", "Lush Lox", "Lush Lox (Female)", "A daily tablet with minoxidil, biotin, vitamin D3 and K2."],
      ["follicle-fuel-1", "Follicle Fuel 1", "Folicle Fuel 1 (Male)", "A daily tablet with finasteride, minoxidil, biotin, vitamin D3 and K2."],
      ["follicle-fuel-2", "Follicle Fuel 2", "Folicle Fuel 2 (Male)", "A daily tablet with dutasteride, minoxidil, biotin, vitamin D3 and K2."],
      ["regrow-fuel", "ReGrow Fuel", "ReGrow Fuel (Male)", "A daily tablet with minoxidil, GHK-Cu, apigenin and fisetin."],
    ] as const
  ).map(([slug, name, sheetName, summary]): ProductRule => ({
    slug, name, category: "hair", form: "tablet", goalTags: ["hair"], summary, needsRename: true, supplyNote: "30 tablets",
    b: { match: doseIs(sheetName), label: count },
  })),
  {
    slug: "oral-minoxidil", name: "Oral minoxidil", category: "hair", form: "oral", goalTags: ["hair"],
    summary: "Minoxidil as a daily oral dose.", status: "coming_soon", a: [{ name: "Minoxidil" }],
  },

  // 8. Men's hormones
  {
    slug: "testosterone-cypionate", name: "Testosterone cypionate", category: "mens-hormones", form: "injection", goalTags: ["hormones"],
    summary: "Injectable testosterone for men with low testosterone.", controlled: true, requiredLabs: MENS_TRT_LABS,
    a: [{ name: "Testosterone Cypionate Injection#men" }],
    b: { match: (r) => r.sheet === "trt" && lc(r.step) === "injectable testosterone", label: (r) => `${r.medication.trim()} · ${r.strength} · ${r.size}` },
  },
  {
    slug: "testosterone-cream", name: "Testosterone cream", category: "mens-hormones", form: "cream", goalTags: ["hormones"],
    summary: "Testosterone as a daily topical cream.", controlled: true, requiredLabs: MENS_TRT_LABS,
    a: [{ name: "Testosterone Cream 3%" }],
    b: { match: (r) => lc(r.step) === "topical testosterone", label: (r) => `${r.medication.trim()} · ${r.strength} · ${r.size}` },
  },
  {
    slug: "testosterone-capsules", name: "Testosterone capsules", category: "mens-hormones", form: "capsule", goalTags: ["hormones"],
    summary: "Oral testosterone in capsule form.", controlled: true, requiredLabs: MENS_TRT_LABS,
    b: { match: (r) => lc(r.step) === "oral testosterone", label: (r) => `${r.size.replace(/units?/i, "count")}` },
  },
  {
    slug: "enclomiphene", name: "Enclomiphene", category: "mens-hormones", form: "capsule", goalTags: ["hormones"],
    summary: "An oral option that signals your body to make more of its own testosterone.", requiredLabs: MENS_TRT_LABS,
    a: [{ name: "Enclomiphene Oral" }], b: { match: med("Enclomiphene"), label: (r) => `${r.strength} ${r.type.toLowerCase()}` },
  },
  {
    slug: "clomiphene", name: "Clomiphene", category: "mens-hormones", form: "capsule", goalTags: ["hormones"],
    summary: "An oral option that supports your body's own testosterone production.",
    b: { match: med("Clomiphene"), label: (r) => `${r.strength} · 30 count` },
  },
  {
    slug: "anastrozole", name: "Anastrozole", category: "mens-hormones", form: "tablet", goalTags: ["hormones"],
    summary: "An oral option that helps keep estrogen in range while on testosterone.",
    a: [{ name: "Anastrozole Oral" }], b: { match: med("Anastrozole"), label: (r) => `${r.strength} ${r.type.toLowerCase()}` },
  },
  {
    slug: "exemestane", name: "Exemestane", category: "mens-hormones", form: "tablet", goalTags: ["hormones"],
    summary: "An oral option for estrogen control.", b: { match: med("Exemestine"), label: (r) => `${r.strength} · 30 count` },
  },
  {
    slug: "tamoxifen", name: "Tamoxifen", category: "mens-hormones", form: "tablet", goalTags: ["hormones"],
    summary: "An oral option sometimes used alongside testosterone support.", b: { match: med("Tamoxifen"), label: (r) => `${r.strength} · 30 count` },
  },
  {
    slug: "hcg", name: "hCG", category: "mens-hormones", form: "injection", goalTags: ["hormones"],
    summary: "An injection that supports your body's own testosterone production.", supplyNote: "3-month supply", requiredLabs: MENS_TRT_LABS,
    a: [{ name: "hCG (Prenyl)" }], b: { match: med("HCG"), label: strengthSize },
  },
  {
    slug: "gonadorelin", name: "Gonadorelin", category: "mens-hormones", form: "tablet", goalTags: ["hormones"],
    summary: "A dissolving tablet that supports your body's own hormone signaling.",
    b: { match: medStarts("Gonadorelin"), label: (r) => `${r.strength} · 30 count` },
  },
  {
    slug: "cabergoline", name: "Cabergoline", category: "mens-hormones", form: "tablet", goalTags: ["hormones"],
    summary: "An oral option for prolactin control.", b: { match: med("Cabergoline"), label: (r) => `${r.strength} · 30 count` },
  },
  {
    slug: "dhea", name: "DHEA", category: "mens-hormones", form: "capsule", goalTags: ["hormones", "energy"],
    summary: "A hormone your body makes on its own, as a daily capsule.",
    b: { match: (r) => lc(r.step) === "adjunct (dhea)", label: (r) => `${r.strength} · 30 count` },
  },

  // 9. Women's hormones
  {
    slug: "estradiol-cream", name: "Estradiol cream", category: "womens-hormones", form: "cream", goalTags: ["hormones"],
    summary: "Estradiol as a daily topical cream.",
    a: [{ name: "Estradiol Topical Cream 0.06%" }],
    b: { match: (r) => lc(r.step) === "estrogen - topical (skin)" && med("Estradiol")(r), label: strengthSize },
  },
  {
    slug: "estradiol-vaginal-cream", name: "Estradiol vaginal cream", category: "womens-hormones", form: "cream", goalTags: ["hormones", "sexual_health"],
    summary: "Estradiol as a vaginal cream.",
    a: [{ name: "Estradiol Vaginal Cream" }],
    b: { match: (r) => lc(r.step) === "estrogen - vaginal" && med("Estradiol")(r), label: strengthSize },
  },
  {
    slug: "estradiol-capsules", name: "Estradiol capsules", category: "womens-hormones", form: "capsule", goalTags: ["hormones"],
    summary: "Estradiol as a daily oral capsule.",
    b: { match: (r) => lc(r.step) === "estrogen - oral", label: (r) => `${r.strength} · 30 count` },
  },
  {
    slug: "estradiol-patches", name: "Estradiol patches", category: "womens-hormones", form: "patch", goalTags: ["hormones"],
    summary: "Estradiol as a skin patch.", status: "out_of_stock",
    a: [{ name: "Estradiol Patches (Out of Stock due to Nationwide Shortage)" }],
  },
  {
    slug: "estriol-cream", name: "Estriol cream", category: "womens-hormones", form: "cream", goalTags: ["hormones"],
    summary: "Estriol as a topical or vaginal cream.",
    b: { match: med("Estriol"), label: (r) => `${r.step.replace("Estrogen - ", "").replace(" (Skin)", "")} · ${r.strength} · ${r.size}` },
  },
  {
    slug: "progesterone-oral", name: "Progesterone capsules", category: "womens-hormones", form: "capsule", goalTags: ["hormones", "sleep"],
    summary: "Progesterone as a nightly oral capsule.",
    a: [{ name: "Progesterone Oral" }],
    b: { match: (r) => lc(r.step) === "progesterone - oral", label: (r) => `${r.strength} · 30 count` },
  },
  {
    slug: "progesterone-troche", name: "Progesterone troche", category: "womens-hormones", form: "troche", goalTags: ["hormones", "sleep"],
    summary: "Progesterone as a dissolving troche.",
    b: { match: (r) => lc(r.step) === "progesterone - troche", label: (r) => `${r.strength} · 30 count` },
  },
  {
    slug: "progesterone-cream", name: "Progesterone cream", category: "womens-hormones", form: "cream", goalTags: ["hormones"],
    summary: "Progesterone as a topical cream.",
    b: { match: (r) => lc(r.step) === "progesterone - topical", label: (r) => r.strength.replace("gm", " g") },
  },
  {
    slug: "estradiol-progesterone-cream", name: "Estradiol / progesterone cream", category: "womens-hormones", form: "cream", goalTags: ["hormones"],
    summary: "Estradiol and progesterone combined in one daily cream.",
    b: { match: medStarts("HRT CREAM"), label: strengthSize },
  },
  {
    slug: "testosterone-gel-women", name: "Testosterone gel for women", category: "womens-hormones", form: "cream", goalTags: ["hormones", "energy"],
    summary: "Testosterone at a dose set for women, as a topical gel.", controlled: true, requiredLabs: WOMENS_TRT_LABS,
    a: [{ name: "Testosterone Gel" }],
  },
  {
    slug: "testosterone-cream-women", name: "Testosterone cream for women", category: "womens-hormones", form: "cream", goalTags: ["hormones"],
    summary: "Testosterone at a dose set for women, as a topical or vaginal cream.", controlled: true, requiredLabs: WOMENS_TRT_LABS,
    b: { match: (r) => lc(r.step) === "testosterone - female dose", label: (r) => `${r.medication.trim()} · ${r.strength.toLowerCase()} · ${r.size}` },
  },
  {
    slug: "testosterone-cypionate-women", name: "Testosterone cypionate for women", category: "womens-hormones", form: "injection", goalTags: ["hormones"],
    summary: "Injectable testosterone at a dose set for women.", controlled: true, requiredLabs: WOMENS_TRT_LABS,
    a: [{ name: "Testosterone Cypionate Injection#women" }],
  },
  {
    slug: "dhea-pregnenolone", name: "DHEA / pregnenolone", category: "womens-hormones", form: "capsule", goalTags: ["hormones", "energy"],
    summary: "DHEA with or without pregnenolone, as a daily capsule.",
    b: { match: (r) => lc(r.step) === "adjunct (dhea / pregnenolone)", label: (r) => `${r.strength} · 30 count` },
  },
  {
    slug: "scream-cream", name: "Scream Cream", category: "womens-hormones", form: "cream", goalTags: ["sexual_health", "hormones"],
    summary: "A topical cream for women with arginine, pentoxifylline, sildenafil and testosterone.",
    needsRename: true, controlled: true, requiredLabs: WOMENS_TRT_LABS,
    b: { match: med("Scream Cream"), label: (r) => r.size.replace("gm", " g") },
  },
];

/** Tasso at-home kits shown first on /labs. Panel numbers from supplier B's Tasso sheet. */
export const FEATURED_TASSO_PANELS = [1, 2, 5, 7, 11, 18, 22, 23];
