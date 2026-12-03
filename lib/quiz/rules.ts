/**
 * Quiz scoring rules. Deterministic and explainable: no AI.
 *
 * How a result is chosen (see score.ts):
 *  1. Take the candidate lists for the visitor's goals, top goal first.
 *  2. Drop anything not active, not available in the visitor's state, in a form they didn't pick,
 *     or meant for the other sex.
 *  3. Score = base (top goal 100, then 60, then 40) minus 4 per position in the list, plus modifiers.
 *  4. Show up to 3: at most 2 from the top goal while another goal has a match.
 *
 * Product slugs here must exist in data/catalog.seed.json (a unit test checks).
 */
import type { Form } from "@/lib/catalog/types";
import type { FormChoice, GoalId, QuizAnswers } from "./questions";
import { topGoal } from "./questions";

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

/** Product forms each quiz choice allows. A product shows only if its form is in one of the picked choices. */
export const FORM_CHOICES: Record<FormChoice, Form[]> = {
  injection: ["injection"],
  swallow: ["oral", "tablet", "capsule"],
  under_tongue: ["sublingual", "troche"],
  topical: ["cream", "patch"],
  nasal: ["nasal"],
};

export const allowedForms = (choices: FormChoice[]): Set<Form> => new Set(choices.flatMap((c) => FORM_CHOICES[c]));

export type Modifier = {
  id: string;
  /** Plain description, shown in debug output and tests. */
  describe: string;
  when: (a: QuizAnswers) => boolean;
  slugs: string[];
  points: number;
};

const focusIs = (a: QuizAnswers, goal: GoalId, ...ids: string[]) => topGoal(a) === goal && a.focus.some((f) => ids.includes(f));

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
  {
    id: "short-sleep",
    describe: "Under 6 hours of sleep: lift sleep options",
    when: (a) => a.sleepHours === "under_6",
    slugs: ["sleepe", "dsip", "knockout"],
    points: 4,
  },
  {
    id: "high-stress",
    describe: "High stress: lift calm-and-focus options",
    when: (a) => a.stress === "high",
    slugs: ["semax-selank", "sleepe"],
    points: 4,
  },
  {
    id: "falling-asleep",
    describe: "Sleep: trouble falling asleep",
    when: (a) => focusIs(a, "sleep", "falling"),
    slugs: ["sleepe", "knockout"],
    points: 5,
  },
  {
    id: "nagging-tweak",
    describe: "Recovery: a nagging tweak or stiff joints",
    when: (a) => focusIs(a, "recovery", "nagging", "joints"),
    slugs: ["bpc-157-injection", "wolverine", "tb-500", "bpc-157-oral"],
    points: 5,
  },
  {
    id: "brain-fog",
    describe: "Energy: brain fog",
    when: (a) => focusIs(a, "energy", "fog"),
    slugs: ["semax-nasal-spray", "nad-nasal-spray", "nad-injection"],
    points: 5,
  },
  {
    id: "skin",
    describe: "Longevity: skin",
    when: (a) => focusIs(a, "longevity", "skin"),
    slugs: ["ghk-cu-cream"],
    points: 8,
  },
  {
    id: "simple-routine",
    describe: "Wants a simple routine: lift daily oral and spray options",
    when: (a) => a.priorities.includes("simple"),
    slugs: ["bpc-157-oral", "sleepe", "nad-nasal-spray", "semaglutide-daily-odt", "tirzepatide-daily-odt", "tadalafil", "enclomiphene"],
    points: 3,
  },
];

/** Baseline panel offered when the visitor has no recent blood work. */
export function baselineLabSlug(a: QuizAnswers): string {
  if (a.goals.includes("hormones")) {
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
