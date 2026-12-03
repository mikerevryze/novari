import type { Form, GoalTag, ProductStatus } from "@/lib/catalog/types";
import { isAvailableIn } from "@/lib/states";
import { FOCUS, goalLabel, orderedGoals, type GoalId, type QuizAnswers } from "./questions";
import { allowedForms, baselineLabSlug, CANDIDATES, FALLBACK, FORM_PHRASE, MODIFIERS, type Candidate } from "./rules";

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
  if (!allowedForms(a.forms).has(p.form)) return false;
  if (c.sex && a.sex !== c.sex) return false;
  return true;
}

export function scoreQuiz(a: QuizAnswers, products: QuizProduct[]): QuizOutcome {
  const bySlug = new Map(products.map((p) => [p.slug, p]));
  const goals = orderedGoals(a);
  type Pooled = QuizResult & { from: number };
  const pool = new Map<string, Pooled>();
  const focusLabel = FOCUS[goals[0]].find((f) => a.focus.includes(f.id))?.label.toLowerCase();

  const consider = (goal: GoalId | null, list: Candidate[], base: number, from: number) => {
    list.forEach((c, i) => {
      const p = bySlug.get(c.slug);
      if (!eligible(c, p, a) || pool.has(c.slug)) return;
      let score = base - i * 4;
      const trace = [`${from === 0 ? "top" : from < 9 ? "goal" + (from + 1) : "fallback"}:${goal ?? "fallback"}#${i}`];
      for (const m of MODIFIERS) {
        if (m.when(a) && m.slugs.includes(c.slug)) {
          score += m.points;
          trace.push(m.id);
        }
      }
      const how = FORM_PHRASE[p.form];
      const reason =
        goal == null
          ? `A common place to start for goals like yours, and comes ${how}.`
          : from === 0 && focusLabel
            ? `Fits your top goal, ${goalLabel(goal).toLowerCase()}, and what you said gets in the way (${focusLabel}), and comes ${how}.`
            : `Fits your ${from === 0 ? "top goal" : "goal"}, ${goalLabel(goal).toLowerCase()}, and comes ${how}.`;
      pool.set(c.slug, { slug: c.slug, reason, score, trace, from });
    });
  };

  goals.forEach((g, i) => consider(g, CANDIDATES[g], [100, 60, 40][i], i));

  const sorted = [...pool.values()].sort((x, y) => y.score - x.score || x.slug.localeCompare(y.slug));
  const top = sorted.filter((r) => r.from === 0);
  const others = sorted.filter((r) => r.from > 0);

  // The top goal gets the slots the other goals can't fill: 3 goals -> 1 each, 2 goals -> 2 + 1.
  const otherGoalsWithMatches = new Set(others.map((o) => o.from)).size;
  const picked: Pooled[] = [];
  picked.push(...top.slice(0, 3 - otherGoalsWithMatches));
  // One from each other goal before doubling up.
  for (const g of [1, 2]) {
    const r = others.find((o) => o.from === g && !picked.includes(o));
    if (r && picked.length < 3) picked.push(r);
  }
  for (const r of [...top, ...others]) if (picked.length < 3 && !picked.includes(r)) picked.push(r);

  if (picked.length < 3) {
    consider(null, FALLBACK, 20, 9);
    for (const r of [...pool.values()].filter((r) => r.from === 9)) if (picked.length < 3) picked.push(r);
  }

  return {
    goalTags: goals as GoalTag[],
    results: picked.slice(0, 3).map(({ from: _f, ...r }) => r),
    baselineLab: a.labsRecent === "yes" ? null : baselineLabSlug(a),
    topGoalEmpty: top.length === 0,
  };
}
