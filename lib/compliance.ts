/**
 * Compliance rules for all Novari copy. Single source of truth for:
 *  - words marketing copy must never use
 *  - compound names that must stay off titles, meta, OG, the home hero and /start/*
 *  - the standard disclaimer blocks
 *
 * The unit test in tests/unit/compliance.test.ts scans all copy and source against these lists.
 */

/** Required disclaimer text. These are the only places restricted phrases may appear. */
export const DISCLAIMERS = {
  product:
    "Requires a prescription from a licensed provider after a clinical evaluation. Not all products are right for all patients. Availability varies by state.",
  compounded:
    "Compounded medications are not FDA approved. They are prepared by a licensed 503A compounding pharmacy for an individual patient based on a prescription.",
  labs:
    "Lab panels are for wellness monitoring and are not intended to diagnose, treat, cure, or prevent any disease.",
  general:
    "Novari is not a medical provider. Prescriptions are written only by independent licensed providers after a clinical evaluation, and only if a provider decides one fits.",
  education: "Educational only. Not medical advice.",
} as const;

/**
 * Banned terms. Each entry is a regex source matched case-insensitively with word boundaries.
 * Variants (plural, past tense, -ing) are included where they carry the same claim.
 */
export const BANNED_TERMS: { term: string; pattern: string }[] = [
  { term: "cure", pattern: "cur(e|es|ed|ing)" },
  { term: "treat", pattern: "treat(s|ed|ing|ment|ments)?" },
  { term: "heal", pattern: "heal(s|ed|ing)?" },
  { term: "reverse", pattern: "revers(e|es|ed|ing|al)" },
  { term: "prevent", pattern: "prevent(s|ed|ing|ion|ative)?" },
  { term: "guaranteed", pattern: "guarantee(s|d)?" },
  { term: "risk-free", pattern: "risk[- ]?free" },
  { term: "miracle", pattern: "miracle(s)?" },
  { term: "breakthrough", pattern: "breakthrough(s)?" },
  { term: "no prescription needed", pattern: "no prescription (needed|required|necessary)" },
  { term: "FDA approved", pattern: "fda[- ]approved" },
];

/**
 * Compound / drug names. Allowed only on product detail pages and in catalog data.
 * Never in <title>, meta description, Open Graph, the home hero, or /start/*.
 */
export const COMPOUND_NAMES: string[] = [
  "semaglutide", "tirzepatide", "liraglutide", "glp-1",
  "bpc-157", "bpc 157", "tb-500", "tb 500", "ghk-cu", "kpv", "ll-37", "thymosin",
  "sermorelin", "cjc-1295", "ipamorelin", "tesamorelin", "igf-1",
  "nad+", "mots-c", "ss-31", "epithalon", "epitalon", "glutathione", "naltrexone", "lipo-b", "lipo-mino",
  "semax", "selank", "pinealon", "pe-22-28", "dsip",
  "pt-141", "bremelanotide", "sildenafil", "tadalafil", "oxytocin",
  "minoxidil", "finasteride", "dutasteride",
  "testosterone", "enclomiphene", "clomiphene", "anastrozole", "exemestane", "tamoxifen",
  "hcg", "gonadorelin", "cabergoline", "dhea", "estradiol", "estriol", "progesterone", "pregnenolone",
  "modafinil", "ivermectin", "mebendazole",
];

/** Products that must never be seeded. Matched case-insensitively against product names during import. */
export const EXCLUDED_FROM_CATALOG = ["modafinil", "ivermectin", "mebendazole"];

/** Controlled substances. Matched against product names during import to set `controlled: true`. */
export const CONTROLLED_SUBSTANCES = ["testosterone"];

export type ComplianceViolation = { kind: "banned_term" | "compound_name"; term: string; match: string; index: number };

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Removes the required disclaimer strings so their mandated wording is not flagged. */
export function stripDisclaimers(text: string): string {
  let out = text;
  for (const d of Object.values(DISCLAIMERS)) out = out.split(d).join(" ");
  return out;
}

export function findBannedTerms(text: string): ComplianceViolation[] {
  const clean = stripDisclaimers(text);
  const hits: ComplianceViolation[] = [];
  for (const { term, pattern } of BANNED_TERMS) {
    const re = new RegExp(`\\b${pattern}\\b`, "gi");
    for (const m of clean.matchAll(re)) hits.push({ kind: "banned_term", term, match: m[0], index: m.index ?? 0 });
  }
  return hits;
}

export function findCompoundNames(text: string): ComplianceViolation[] {
  const hits: ComplianceViolation[] = [];
  for (const name of COMPOUND_NAMES) {
    // Names like "nad+" end in a non-word char, so use lookarounds instead of \b.
    const re = new RegExp(`(?<![a-z0-9])${escapeRegex(name)}(?![a-z0-9])`, "gi");
    for (const m of text.matchAll(re)) hits.push({ kind: "compound_name", term: name, match: m[0], index: m.index ?? 0 });
  }
  return hits;
}

/** Copy for goal-level surfaces (titles, meta, OG, home hero, /start/*). */
export function checkGoalSurface(text: string): ComplianceViolation[] {
  return [...findBannedTerms(text), ...findCompoundNames(text)];
}

/** Copy for any marketing surface, including product detail pages. */
export function checkMarketingCopy(text: string): ComplianceViolation[] {
  return findBannedTerms(text);
}
