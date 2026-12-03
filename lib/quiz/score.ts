import type { Form, GoalTag, ProductStatus } from "@/lib/catalog/types";
import { isAvailableIn } from "@/lib/states";
import { goalLabel, type GoalId, type QuizAnswers } from "./questions";
import { baselineLabSlug, CANDIDATES, FALLBACK, FORM_FILTERS, FORM_PHRASE, MODIFIERS, type Candidate } from "./rules";

/** The slice of a product the quiz needs. */
export type QuizProduct = {
  slug: string;
  name: string;
  categorySlug: string;
  form: Form;
  restrictedStates: string[];
  status: ProductStatus;
  summary: string;
  requiredLabs: { slug: string; name: string }[];
};

export type QuizResult = {
  slug: string;
  /** One sentence on why it matched. Never says "recommended" or "right for you". */
  reason: string;
  score: number;
  /** Which rules contributed, for debugging and tests. */
  trace: string[];
};

export type QuizOutcome = {
  goalTags: GoalTag[];
  results: QuizResult[];
  baselineLab: string | null;
  /** True when filters removed every match for the top goal. */
  topGoalEmpty: boolean;
};

function eligible(c: Candidate, p: QuizProduct | undefined, a: QuizAnswers): p is QuizProduct {
  if (!p || p.status !== "active") return false;
  if (!isAvailableIn(p.restrictedStates, a.state)) return false;
  const forms = FORM_FILTERS[a.formPref];
  if (forms && !forms.includes(p.form)) return false;
  if (c.sex && a.sex !== c.sex) return false;
  return true;
}

export function scoreQuiz(a: QuizAnswers, products: QuizProduct[]): QuizOutcome {
  const bySlug = new Map(products.map((p) => [p.slug, p]));
  const pool = new Map<string, QuizResult & { from: "top" | "second" | "fallback" }>();

  const consider = (goal: GoalId | null, list: Candidate[], base: number, from: "top" | "second" | "fallback") => {
    list.forEach((c, i) => {
      const p = bySlug.get(c.slug);
      if (!eligible(c, p, a) || pool.has(c.slug)) return;
      let score = base - i * 4;
      const trace = [`${from}:${goal ?? "fallback"}#${i}`];
      for (const m of MODIFIERS) {
        if (m.when(a) && m.slugs.includes(c.slug)) {
          score += m.points;
          trace.push(m.id);
        }
      }
      const which = from === "top" ? "top goal" : from === "second" ? "second goal" : "goals";
      const reason =
        goal != null
          ? `Matches your ${which}, ${goalLabel(goal).toLowerCase()}, and comes ${FORM_PHRASE[p.form]}.`
          : `A common place to start for people with goals like yours, and comes ${FORM_PHRASE[p.form]}.`;
      pool.set(c.slug, { slug: c.slug, reason, score, trace, from });
    });
  };

  consider(a.goal, CANDIDATES[a.goal], 100, "top");
  if (a.secondaryGoal !== "none" && a.secondaryGoal !== a.goal) consider(a.secondaryGoal, CANDIDATES[a.secondaryGoal], 60, "second");

  const sorted = [...pool.values()].sort((x, y) => y.score - x.score || x.slug.localeCompare(y.slug));
  const top = sorted.filter((r) => r.from === "top");
  const second = sorted.filter((r) => r.from === "second");

  const picked: typeof sorted = [];
  picked.push(...top.slice(0, second.length ? 2 : 3));
  picked.push(...second.slice(0, 3 - picked.length));
  for (const r of top.slice(picked.filter((p) => p.from === "top").length)) if (picked.length < 3) picked.push(r);

  if (picked.length < 3) {
    consider(null, FALLBACK, 20, "fallback");
    for (const r of [...pool.values()].filter((r) => r.from === "fallback")) if (picked.length < 3) picked.push(r);
  }

  const goalTags = [a.goal, ...(a.secondaryGoal !== "none" && a.secondaryGoal !== a.goal ? [a.secondaryGoal] : [])] as GoalTag[];

  return {
    goalTags,
    results: picked.slice(0, 3).map(({ from: _f, ...r }) => r),
    baselineLab: a.labsRecent === "yes" ? null : baselineLabSlug(a),
    topGoalEmpty: top.length === 0,
  };
}
