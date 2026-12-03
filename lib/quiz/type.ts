/**
 * The "Novari type" at the end of the quiz: a fun, shareable label like "The Wired Night Owl".
 * Built from the top goal (the noun) and one lifestyle answer (the adjective). The shared card
 * never shows products, answers or anything clinical.
 */
import type { GoalId, QuizAnswers } from "./questions";
import { topGoal } from "./questions";

export const NOUNS: Record<GoalId, { slug: string; name: string; line: string }> = {
  recovery: { slug: "rebuilder", name: "Rebuilder", line: "You go hard and want to bounce back harder." },
  sleep: { slug: "night-owl", name: "Night Owl", line: "Your mind runs late. You want nights that actually recharge you." },
  energy: { slug: "spark", name: "Spark", line: "You're built to go, and you want fuel that lasts past 2 p.m." },
  longevity: { slug: "long-gamer", name: "Long Gamer", line: "You're playing for the next decade, not the next weekend." },
  weight: { slug: "reinventor", name: "Reinventor", line: "You're ready for a new chapter, and you want it to stick." },
  hormones: { slug: "rebalancer", name: "Rebalancer", line: "You want to feel like yourself again, on all cylinders." },
  sexual_health: { slug: "charmer", name: "Charmer", line: "Confidence is the goal, on your terms." },
  hair: { slug: "mane-event", name: "Mane Event", line: "Keeping what you've got, and going for more." },
};

export const ADJECTIVES = {
  underslept: { name: "Underslept", line: "Running on fumes, and so done with it." },
  wired: { name: "Wired", line: "A lot on your plate and a mind that won't switch off." },
  relentless: { name: "Relentless", line: "Rest days make you itchy." },
  "all-in": { name: "All-In", line: "Once you decide, you're moving." },
  seasoned: { name: "Seasoned", line: "You know your body, and you know what you want from it." },
  "fresh-start": { name: "Fresh-Start", line: "Day one beats one day." },
  steady: { name: "Steady", line: "Consistent, curious and ready to level up." },
} as const;
export type AdjectiveId = keyof typeof ADJECTIVES;

export type NovariType = {
  slug: string;
  title: string;
  lines: [string, string];
  /** 0 to 100, for the three bars on the card. */
  stats: { drive: number; recharge: number; calm: number };
};

export function adjectiveFor(a: Pick<QuizAnswers, "sleepHours" | "stress" | "activity" | "timeline" | "age">): AdjectiveId {
  if (a.sleepHours === "under_6") return "underslept";
  if (a.stress === "high") return "wired";
  if (a.activity === "most_days") return "relentless";
  if (a.timeline === "now") return "all-in";
  if (a.age === "50_59" || a.age === "60_plus") return "seasoned";
  if (a.activity === "rarely") return "fresh-start";
  return "steady";
}

const DRIVE = { most_days: 92, "3_4": 74, "1_2": 48, rarely: 26 } as const;
const RECHARGE = { under_6: 24, "6_7": 52, "7_8": 78, "8_plus": 90 } as const;
const CALM = { low: 88, medium: 60, high: 22 } as const;

export function buildType(adj: AdjectiveId, goal: GoalId, stats: NovariType["stats"] = { drive: 60, recharge: 60, calm: 60 }): NovariType {
  const n = NOUNS[goal];
  const ad = ADJECTIVES[adj];
  return { slug: `${adj}-${n.slug}`, title: `The ${ad.name} ${n.name}`, lines: [ad.line, n.line], stats };
}

export function novariType(a: QuizAnswers): NovariType {
  return buildType(adjectiveFor(a), topGoal(a)!, { drive: DRIVE[a.activity], recharge: RECHARGE[a.sleepHours], calm: CALM[a.stress] });
}

/** Every possible type, for the public share pages. */
export const ALL_TYPES = (Object.keys(ADJECTIVES) as AdjectiveId[]).flatMap((adj) =>
  (Object.keys(NOUNS) as GoalId[]).map((goal) => buildType(adj, goal)),
);

export function typeFromSlug(slug: string): NovariType | null {
  return ALL_TYPES.find((t) => t.slug === slug) ?? null;
}
