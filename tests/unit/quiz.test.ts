import { describe, expect, it } from "vitest";
import seed from "@/data/catalog.seed.json";
import type { CatalogSeed } from "@/lib/catalog/types";
import { checkMarketingCopy } from "@/lib/compliance";
import { FOCUS, FORMS, GOALS, SEXES, visibleQuestions, type FormChoice, type QuizAnswers } from "@/lib/quiz/questions";
import { allowedForms, baselineLabSlug, CANDIDATES, FALLBACK, MODIFIERS } from "@/lib/quiz/rules";
import { ALL_TYPES, novariType, typeFromSlug } from "@/lib/quiz/type";
import { quizAnswersSchema } from "@/lib/quiz/schema";
import { scoreQuiz, type QuizProduct } from "@/lib/quiz/score";
import { US_STATES } from "@/lib/states";

const catalog = seed as CatalogSeed;
const products: QuizProduct[] = catalog.products.map((p) => ({
  slug: p.slug,
  name: p.name,
  categorySlug: p.categorySlug,
  form: p.form,
  restrictedStates: p.restrictedStates,
  status: p.status,
  summary: p.summary,
  requiredLabs: p.requiredLabPanelSlugs.map((s) => ({ slug: s, name: s })),
}));
const bySlug = new Map(products.map((p) => [p.slug, p]));

const base: QuizAnswers = {
  state: "TX",
  age: "40_49",
  sex: "male",
  goals: ["recovery", "sleep"],
  primaryGoal: "recovery",
  focus: [],
  activity: "3_4",
  sleepHours: "7_8",
  stress: "medium",
  forms: FORMS.map((f) => f.id),
  labsRecent: "no",
  tried: ["none"],
  priorities: ["results"],
  timeline: "month",
};
const solo = (goal: QuizAnswers["primaryGoal"]): Partial<QuizAnswers> => ({ goals: [goal], primaryGoal: goal, focus: [] });
const run = (over: Partial<QuizAnswers> = {}) => scoreQuiz({ ...base, ...over }, products);

describe("rules config", () => {
  it("every slug in the rules exists in the catalog", () => {
    const slugs = [
      ...Object.values(CANDIDATES).flat().map((c) => c.slug),
      ...FALLBACK.map((c) => c.slug),
      ...MODIFIERS.flatMap((m) => m.slugs),
    ];
    expect(slugs.filter((s) => !bySlug.has(s))).toEqual([]);
  });

  it("every baseline lab exists", () => {
    const labs = new Set(catalog.labPanels.map((l) => l.slug));
    for (const sex of SEXES) for (const goal of GOALS) {
      expect(labs.has(baselineLabSlug({ ...base, sex: sex.id, ...solo(goal.id) } as QuizAnswers))).toBe(true);
    }
  });

  it("every goal has candidates", () => {
    for (const g of GOALS) expect(CANDIDATES[g.id].length).toBeGreaterThan(0);
  });
});

describe("scoreQuiz", () => {
  it("is deterministic", () => {
    expect(run()).toEqual(run());
  });

  it("returns up to 3 unique results: 2 for the top goal, 1 for the second", () => {
    const out = run();
    expect(out.results).toHaveLength(3);
    expect(new Set(out.results.map((r) => r.slug)).size).toBe(3);
    expect(out.results.filter((r) => r.trace[0].startsWith("top:")).length).toBe(2);
    expect(out.results.filter((r) => r.trace[0].startsWith("goal2:")).length).toBe(1);
    expect(out.goalTags).toEqual(["recovery", "sleep"]);
  });

  it("puts the goal picked as most important first", () => {
    const out = run({ primaryGoal: "sleep" });
    expect(out.goalTags).toEqual(["sleep", "recovery"]);
    expect(out.results[0].trace[0]).toBe("top:sleep#0");
  });

  it("gives each of 3 goals a match", () => {
    const out = run({ goals: ["recovery", "sleep", "energy"] });
    expect(out.results.map((r) => r.trace[0].split(":")[0])).toEqual(["top", "goal2", "goal3"]);
  });

  it("fills all 3 from the top goal when there is one goal", () => {
    const out = run(solo("recovery"));
    expect(out.results.every((r) => r.trace[0].startsWith("top:"))).toBe(true);
    expect(out.goalTags).toEqual(["recovery"]);
  });

  it("uses what gets in the way in the reason and the score", () => {
    const out = run({ ...solo("sleep"), focus: ["falling"] });
    expect(out.results[0].reason).toContain("falling asleep takes forever");
    expect(out.results.find((r) => r.slug === "sleepe")?.trace).toContain("falling-asleep");
  });

  it("filters out products restricted in the visitor's state", () => {
    const out = run({ state: "KY" });
    for (const r of out.results) expect(bySlug.get(r.slug)!.restrictedStates).not.toContain("KY");
    expect(out.results.map((r) => r.slug)).not.toContain("bpc-157-injection");
  });

  it("only shows forms the visitor picked", () => {
    const noShots: FormChoice[] = ["swallow", "under_tongue", "topical", "nasal"];
    expect(run({ forms: noShots }).results.every((r) => bySlug.get(r.slug)!.form !== "injection")).toBe(true);
    const swallow = allowedForms(["swallow"]);
    expect(run({ forms: ["swallow"] }).results.every((r) => swallow.has(bySlug.get(r.slug)!.form))).toBe(true);
  });

  it("form choices don't overlap", () => {
    const seen = FORMS.flatMap((f) => [...allowedForms([f.id])]);
    expect(new Set(seen).size).toBe(seen.length);
  });

  it("respects sex-specific options", () => {
    const f = run({ sex: "female", goals: ["hormones", "sexual_health"], primaryGoal: "hormones" });
    expect(f.results.map((r) => r.slug)).not.toContain("testosterone-cypionate");
    expect(f.results.map((r) => r.slug)).not.toContain("tadalafil");
    const m = run(solo("sexual_health"));
    expect(m.results[0].slug).toBe("tadalafil");
    expect(m.results.map((r) => r.slug)).not.toContain("lust");
  });

  it("applies modifiers and records them in the trace", () => {
    const out = run({ tried: ["peptides"], activity: "most_days" });
    const bpc = out.results.find((r) => r.slug === "bpc-157-injection");
    expect(bpc?.trace).toEqual(expect.arrayContaining(["trains-often", "tried-peptides"]));
  });

  it("offers a baseline lab only without recent blood work", () => {
    expect(run({ labsRecent: "yes" }).baselineLab).toBeNull();
    expect(run({ labsRecent: "no" }).baselineLab).toBe("mens-comprehensive-panel");
    expect(run({ labsRecent: "not_sure", sex: "female", ...solo("hormones") }).baselineLab).toBe("womens-hormonal-health-panel");
  });

  it("holds every constraint across all goals, sexes, form preferences and states", () => {
    const formSets: FormChoice[][] = [FORMS.map((f) => f.id), ...FORMS.map((f) => [f.id]), ["swallow", "under_tongue"]];
    for (const goal of GOALS) for (const sex of SEXES) for (const forms of formSets) for (const st of US_STATES) {
      const a: QuizAnswers = { ...base, ...solo(goal.id), sex: sex.id, forms, state: st.code } as QuizAnswers;
      const out = scoreQuiz(a, products);
      expect(out.results.length).toBeLessThanOrEqual(3);
      for (const r of out.results) {
        const p = bySlug.get(r.slug)!;
        expect(p.status).toBe("active");
        expect(p.restrictedStates).not.toContain(st.code);
        expect(allowedForms(forms).has(p.form)).toBe(true);
        const cand = [...Object.values(CANDIDATES).flat(), ...FALLBACK].find((c) => c.slug === r.slug && (!c.sex || c.sex === sex.id));
        expect(cand, `${r.slug} for ${sex.id}`).toBeTruthy();
      }
    }
  });

  it("reasons are one sentence, compliant, and never call a product recommended or right for you", () => {
    for (const goal of GOALS) for (const sex of SEXES) {
      for (const focus of [[], [FOCUS[goal.id][0].id]]) for (const r of run({ ...solo(goal.id), focus, sex: sex.id }).results) {
        expect(r.reason).toMatch(/^[^.]+\.$/);
        expect(r.reason.toLowerCase()).not.toMatch(/recommend|right for you|best for you/);
        expect(checkMarketingCopy(r.reason)).toEqual([]);
      }
    }
  });
});

describe("answer validation", () => {
  it("accepts complete answers and rejects junk", () => {
    expect(quizAnswersSchema.safeParse(base).success).toBe(true);
    expect(quizAnswersSchema.safeParse({ ...base, state: "ZZ" }).success).toBe(false);
    expect(quizAnswersSchema.safeParse({ ...base, tried: [] }).success).toBe(false);
    expect(quizAnswersSchema.safeParse({ ...base, conditions: "x" }).data).not.toHaveProperty("conditions");
    expect(quizAnswersSchema.safeParse({ ...base, goals: ["recovery", "sleep", "energy", "hair"] }).success).toBe(false);
    expect(quizAnswersSchema.safeParse({ ...base, primaryGoal: "hair" }).success).toBe(false);
    expect(quizAnswersSchema.safeParse({ ...base, focus: ["falling"] }).success).toBe(false); // sleep focus, recovery top goal
    expect(quizAnswersSchema.safeParse({ ...base, forms: [] }).success).toBe(false);
    expect(quizAnswersSchema.safeParse({ ...base, priorities: ["results", "price", "simple"] }).success).toBe(false);
  });

  it("asks 'if you could only fix one' only with more than one goal", () => {
    expect(visibleQuestions(solo("sleep")).map((q) => q.id)).not.toContain("primaryGoal");
    expect(visibleQuestions(base).map((q) => q.id)).toContain("primaryGoal");
  });
});

describe("Novari type", () => {
  it("names the type from the top goal and a lifestyle answer", () => {
    expect(novariType({ ...base, ...solo("sleep"), stress: "high" } as QuizAnswers).title).toBe("The Wired Night Owl");
    expect(novariType({ ...base, sleepHours: "under_6", stress: "high" }).title).toBe("The Underslept Rebuilder");
    expect(novariType(base).title).toBe("The Steady Rebuilder");
  });
  it("every type has a unique slug that round-trips, and compliant copy", () => {
    expect(new Set(ALL_TYPES.map((t) => t.slug)).size).toBe(ALL_TYPES.length);
    for (const t of ALL_TYPES) {
      expect(typeFromSlug(t.slug)?.title).toBe(t.title);
      expect(checkMarketingCopy(`${t.title} ${t.lines.join(" ")}`)).toEqual([]);
    }
  });
});
