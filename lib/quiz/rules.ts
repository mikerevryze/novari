/**
 * Quiz scoring rules. Deterministic and explainable: no AI.
 *
 * How a result is chosen (see score.ts):
 *  1. Take the candidate list for the top goal and the second goal.
 *  2. Drop anything not active, not available in the visitor's state, outside their form preference,
 *     or meant for the other sex.
 *  3. Score = base (top goal 100, second goal 60) minus 4 per position in the list, plus any modifiers.
 *  4. Show up to 3: at most 2 from the top goal while the second goal has a match.
 *
 * Product slugs here must exist in data/catalog.seed.json (a unit test checks).
 */
import type { Form } from "@/lib/catalog/types";
import type { GoalId, QuizAnswers } from "./questions";

export type Sex = "male" | "female";
export type Candidate = { slug: string; sex?: Sex };

export const CANDIDATES: Record<GoalId, Candidate[]> = {
  recovery: [
    { slug: "bpc-157-injection" },
    { slug: "wolverine" },
    { slug: "bpc-157-oral" },
    { slug: "tb-500" },
    { slug: "kpv-oral" },
    { slug: "cjc-1295-ipamorelin" },
    { slug: "ghk-cu-cream" },
  ],
  sleep: [
    { slug: "sleepe" },
    { slug: "dsip" },
    { slug: "cjc-1295-ipamorelin" },
    { slug: "progesterone-oral", sex: "female" },
    { slug: "knockout" },
    { slug: "semax-selank" },
  ],
  energy: [
    { slug: "nad-injection" },
    { slug: "nad-nasal-spray" },
    { slug: "mic-b12" },
    { slug: "mots-c" },
    { slug: "semax-nasal-spray" },
    { slug: "lipo-b" },
  ],
  longevity: [
    { slug: "nad-injection" },
    { slug: "epithalon" },
    { slug: "low-dose-naltrexone" },
    { slug: "ss-31" },
    { slug: "glutathione" },
    { slug: "nad-nasal-spray" },
    { slug: "ghk-cu-cream" },
  ],
  weight: [
    { slug: "semaglutide-injectable" },
    { slug: "tirzepatide-injectable" },
    { slug: "semaglutide-daily-odt" },
    { slug: "tirzepatide-daily-odt" },
    { slug: "semaglutide-sublingual" },
    { slug: "tirzepatide-sublingual" },
  ],
  hormones: [
    { slug: "enclomiphene", sex: "male" },
    { slug: "testosterone-cypionate", sex: "male" },
    { slug: "testosterone-cream", sex: "male" },
    { slug: "progesterone-oral", sex: "female" },
    { slug: "estradiol-cream", sex: "female" },
    { slug: "dhea-pregnenolone", sex: "female" },
    { slug: "testosterone-cream-women", sex: "female" },
  ],
  sexual_health: [
    { slug: "tadalafil", sex: "male" },
    { slug: "sildenafil", sex: "male" },
    { slug: "lust", sex: "female" },
    { slug: "pt-141" },
    { slug: "red-pill", sex: "male" },
    { slug: "scream-cream", sex: "female" },
  ],
  hair: [
    { slug: "follicle-fuel-1", sex: "male" },
    { slug: "lush-lox", sex: "female" },
    { slug: "regrow-fuel", sex: "male" },
    { slug: "follicle-fuel-2", sex: "male" },
  ],
};

/** Used to fill empty slots when the visitor's filters leave fewer than 3 matches. */
export const FALLBACK: Candidate[] = [{ slug: "nad-nasal-spray" }, { slug: "low-dose-naltrexone" }, { slug: "sleepe" }];

export const FORM_FILTERS: Record<QuizAnswers["formPref"], Form[] | null> = {
  any: null,
  no_injections: ["oral", "sublingual", "tablet", "capsule", "troche", "cream", "nasal", "patch"],
  oral_only: ["oral", "sublingual", "tablet", "capsule", "troche"],
};

export type Modifier = {
  id: string;
  /** Plain description, shown in debug output and tests. */
  describe: string;
  when: (a: QuizAnswers) => boolean;
  slugs: string[];
  points: number;
};

export const MODIFIERS: Modifier[] = [
  {
    id: "trains-often",
    describe: "Trains 3+ days a week: lift recovery options",
    when: (a) => a.activity === "most_days" || a.activity === "3_4",
    slugs: ["bpc-157-injection", "wolverine", "tb-500", "bpc-157-oral"],
    points: 6,
  },
  {
    id: "forty-plus",
    describe: "Age 40+: lift growth hormone and longevity options",
    when: (a) => ["40_49", "50_59", "60_plus"].includes(a.age),
    slugs: ["cjc-1295-ipamorelin", "nad-injection", "epithalon", "sermorelin"],
    points: 5,
  },
  {
    id: "tried-peptides",
    describe: "Tried peptides before: lift injectable peptides",
    when: (a) => a.tried.includes("peptides"),
    slugs: ["bpc-157-injection", "wolverine", "cjc-1295-ipamorelin", "mots-c", "dsip", "ss-31"],
    points: 4,
  },
  {
    id: "new-to-this",
    describe: "Tried none of these: lift simpler non-injectable options",
    when: (a) => a.tried.includes("none"),
    slugs: ["bpc-157-oral", "sleepe", "nad-nasal-spray", "semaglutide-daily-odt", "tadalafil", "enclomiphene"],
    points: 4,
  },
  {
    id: "tried-hormones",
    describe: "Tried hormone therapy: lift testosterone options",
    when: (a) => a.tried.includes("hormones"),
    slugs: ["testosterone-cypionate", "testosterone-cream", "testosterone-cream-women"],
    points: 5,
  },
];

/** Baseline panel offered when the visitor has no recent blood work. */
export function baselineLabSlug(a: QuizAnswers): string {
  if (a.goal === "hormones" || a.secondaryGoal === "hormones") {
    return a.sex === "female" ? "womens-hormonal-health-panel" : a.sex === "male" ? "mens-hormonal-health-panel" : "metabolic-health-panel";
  }
  return a.sex === "female" ? "womens-comprehensive-panel" : a.sex === "male" ? "mens-comprehensive-panel" : "metabolic-health-panel";
}

export const FORM_PHRASE: Record<Form, string> = {
  injection: "as an injection",
  oral: "by mouth",
  sublingual: "as drops under the tongue",
  tablet: "as a tablet",
  capsule: "as a capsule",
  troche: "as a dissolving troche",
  cream: "as a cream",
  nasal: "as a nasal spray",
  patch: "as a patch",
};
