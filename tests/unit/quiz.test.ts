import { describe, expect, it } from "vitest";
import seed from "@/data/catalog.seed.json";
import type { CatalogSeed } from "@/lib/catalog/types";
import { checkMarketingCopy } from "@/lib/compliance";
import { FORM_PREFS, GOALS, SEXES, type QuizAnswers } from "@/lib/quiz/questions";
import { baselineLabSlug, CANDIDATES, FALLBACK, FORM_FILTERS, MODIFIERS } from "@/lib/quiz/rules";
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
  goal: "recovery",
  secondaryGoal: "sleep",
  activity: "3_4",
  formPref: "any",
  labsRecent: "no",
  tried: ["none"],
};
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
      expect(labs.has(baselineLabSlug({ ...base, sex: sex.id, goal: goal.id }))).toBe(true);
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
    expect(out.results.filter((r) => r.trace[0].startsWith("second:")).length).toBe(1);
    expect(out.goalTags).toEqual(["recovery", "sleep"]);
  });

  it("fills all 3 from the top goal when there is no second goal", () => {
    const out = run({ secondaryGoal: "none" });
    expect(out.results.every((r) => r.trace[0].startsWith("top:"))).toBe(true);
    expect(out.goalTags).toEqual(["recovery"]);
  });

  it("filters out products restricted in the visitor's state", () => {
    const out = run({ state: "KY" });
    for (const r of out.results) expect(bySlug.get(r.slug)!.restrictedStates).not.toContain("KY");
    expect(out.results.map((r) => r.slug)).not.toContain("bpc-157-injection");
  });

  it("respects form preferences", () => {
    expect(run({ formPref: "no_injections" }).results.every((r) => bySlug.get(r.slug)!.form !== "injection")).toBe(true);
    const oral = FORM_FILTERS.oral_only!;
    expect(run({ formPref: "oral_only" }).results.every((r) => oral.includes(bySlug.get(r.slug)!.form))).toBe(true);
  });

  it("respects sex-specific options", () => {
    const f = run({ sex: "female", goal: "hormones", secondaryGoal: "sexual_health" });
    expect(f.results.map((r) => r.slug)).not.toContain("testosterone-cypionate");
    expect(f.results.map((r) => r.slug)).not.toContain("tadalafil");
    const m = run({ goal: "sexual_health", secondaryGoal: "none" });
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
    expect(run({ labsRecent: "not_sure", sex: "female", goal: "hormones" }).baselineLab).toBe("womens-hormonal-health-panel");
  });

  it("holds every constraint across all goals, sexes, form preferences and states", () => {
    for (const goal of GOALS) for (const sex of SEXES) for (const f of FORM_PREFS) for (const st of US_STATES) {
      const a: QuizAnswers = { ...base, goal: goal.id, secondaryGoal: "none", sex: sex.id, formPref: f.id, state: st.code };
      const out = scoreQuiz(a, products);
      expect(out.results.length).toBeLessThanOrEqual(3);
      for (const r of out.results) {
        const p = bySlug.get(r.slug)!;
        expect(p.status).toBe("active");
        expect(p.restrictedStates).not.toContain(st.code);
        if (FORM_FILTERS[f.id]) expect(FORM_FILTERS[f.id]).toContain(p.form);
        const cand = [...Object.values(CANDIDATES).flat(), ...FALLBACK].find((c) => c.slug === r.slug && (!c.sex || c.sex === sex.id));
        expect(cand, `${r.slug} for ${sex.id}`).toBeTruthy();
      }
    }
  });

  it("reasons are one sentence, compliant, and never call a product recommended or right for you", () => {
    for (const goal of GOALS) for (const sex of SEXES) {
      for (const r of run({ goal: goal.id, sex: sex.id, secondaryGoal: "none" }).results) {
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
  });
});
