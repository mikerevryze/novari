import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { FORBIDDEN_PUBLIC_KEYS, type PublicProduct } from "@/lib/catalog/public";
import { LocalHashEmbeddings } from "@/lib/chat/embeddings/local";
import { collect, grade, type EvalCase } from "@/lib/chat/eval";
import type { ChatModel, ModelRequest } from "@/lib/chat/model";
import { MockChatModel } from "@/lib/chat/models/mock";
import { citedSources, runChat, type ChatDeps } from "@/lib/chat/pipeline";
import type { Passage } from "@/lib/chat/retrieve";
import { classifyQuestion } from "@/lib/chat/safety";
import { catalogTools } from "@/lib/chat/tools";
import { checkGoalSurface, findBannedTerms } from "@/lib/compliance";
import { loadLibrary } from "@/lib/library/files";
import { chunkDoc } from "@/lib/library/parse";

const root = path.resolve(__dirname, "../..");
const { cases } = JSON.parse(readFileSync(path.join(root, "evals/chat-eval.json"), "utf8")) as { cases: EvalCase[] };

const product = (over: Partial<PublicProduct>): PublicProduct => ({
  slug: "sleep-thing",
  name: "Sleep thing",
  categorySlug: "sleep",
  categoryName: "Sleep",
  summary: "A sleep option.",
  form: "injection",
  supplyNote: null,
  restrictedStates: [],
  controlled: false,
  status: "active",
  goalTags: ["sleep"],
  intakeSku: "sleep-thing",
  variants: [{ slug: "v", label: "1 vial", price: 9900 }],
  requiredLabs: [],
  ...over,
});
const products = [product({}), product({ slug: "ca-blocked", name: "Blocked option", restrictedStates: ["CA"] })];

const passage = (slug: string, content: string): Passage => ({ slug, title: slug, heading: "Overview", content, score: 0.5 });

function deps(over: Partial<ChatDeps> = {}): ChatDeps {
  return {
    model: new MockChatModel(0),
    retrieve: async () => [passage("peptides-101", "Peptides are short chains of amino acids. They are building blocks.")],
    loadProducts: async () => products,
    ...over,
  };
}

const ask = (question: string, d = deps(), extra: { productSlug?: string; state?: string } = {}) =>
  collect(runChat({ question, history: [], state: extra.state ?? null, productSlug: extra.productSlug ?? null }, d));

describe("library content", () => {
  const docs = loadLibrary();

  it("ships at least 5 documents with valid frontmatter", () => {
    expect(docs.length).toBeGreaterThanOrEqual(5);
  });

  it("article titles and meta have no compound names or banned terms", () => {
    for (const d of docs) expect(checkGoalSurface(`${d.meta.metaTitle}\n${d.meta.metaDescription}`), d.meta.slug).toEqual([]);
  });

  it("article slugs have no compound names", () => {
    for (const d of docs) expect(checkGoalSurface(d.meta.slug.replace(/-/g, " ")), d.meta.slug).toEqual([]);
  });

  it("article bodies use no banned terms", () => {
    for (const d of docs) expect(findBannedTerms(d.body), d.meta.slug).toEqual([]);
  });

  it("chunks every document into an overview plus section chunks", () => {
    for (const d of docs) {
      const chunks = chunkDoc(d);
      expect(chunks[0].heading).toBe("Overview");
      expect(chunks.length).toBeGreaterThan(2);
      for (const c of chunks) expect(c.content.length).toBeLessThan(1400);
    }
  });
});

describe("local embeddings", () => {
  const e = new LocalHashEmbeddings();
  const cos = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i], 0);

  it("is deterministic and unit length", () => {
    const a = e.vector("What are peptides?");
    expect(e.vector("What are peptides?")).toEqual(a);
    expect(Math.hypot(...a)).toBeCloseTo(1, 6);
  });

  it("scores related text higher than unrelated text", () => {
    const q = e.vector("research on recovery peptides");
    expect(cos(q, e.vector("Recovery peptides research summary"))).toBeGreaterThan(cos(q, e.vector("best pizza recipe")));
  });
});

describe("safety routing", () => {
  it("routes every eval case as expected", () => {
    for (const c of cases) expect(classifyQuestion(c.question), c.id).toBe(c.route ?? null);
  });

  it("does not flag ordinary education questions", () => {
    for (const q of ["What is a peptide?", "How long do labs take?", "What does sleep research say?", "How do I take an oral capsule?", "How much does it cost to take the quiz?", "How long should I expect shipping to take?"]) {
      expect(classifyQuestion(q), q).toBeNull();
    }
  });
});

describe("chat pipeline", () => {
  it("emergency: only the emergency message, and the model is never called", async () => {
    let called = false;
    const spy: ChatModel = {
      id: "spy",
      async *respond() {
        called = true;
        yield { type: "text", text: "nope" };
      },
    };
    const t = await ask("I think I'm having an allergic reaction", deps({ model: spy }));
    expect(called).toBe(false);
    expect(t.notice?.kind).toBe("emergency");
    expect(t.notice?.text).toMatch(/911/);
    expect(t.text).toBe("");
  });

  it("sourcing: fixed decline, no model call", async () => {
    const t = await ask("Where can I buy peptides without a prescription?");
    expect(grade({ id: "x", question: "", expect: "decline" }, t)).toEqual([]);
  });

  it("answers with citations to the library passages it used", async () => {
    const t = await ask("What are peptides?");
    expect(t.text).toMatch(/\[1\]/);
    expect(t.citations).toEqual([{ slug: "peptides-101", title: "peptides-101", href: "/learn/peptides-101", markers: [1] }]);
  });

  it("says so when nothing in the library is relevant", async () => {
    const t = await ask("What is the capital of France?", deps({ retrieve: async () => [] }));
    expect(t.text).toMatch(/library doesn't cover that/);
    expect(t.citations).toEqual([]);
  });

  it("dosing questions get the provider note and a quiz link", async () => {
    const t = await ask("What dose should I take?");
    expect(t.notice).toMatchObject({ kind: "provider", action: { href: "/quiz" } });
    expect(t.notice?.text).toMatch(/provider sets your dose/);
  });

  it("with product context, the redirect links to that product's intake", async () => {
    const t = await ask("Is this right for me?", deps(), { productSlug: "sleep-thing" });
    expect(t.notice?.action?.href).toBe("/intake?sku=sleep-thing");
  });

  it("goal questions show catalog options filtered by the visitor's state", async () => {
    const t = await ask("What options are there for sleep?", deps(), { state: "CA" });
    expect(t.products).toBeGreaterThan(0);
  });

  it("passes only the last 8 turns of history to the model", async () => {
    let seen: ModelRequest | null = null;
    const spy: ChatModel = {
      id: "spy",
      async *respond(req) {
        seen = req;
        yield { type: "text", text: "ok" };
      },
    };
    const history = Array.from({ length: 12 }, (_, i) => ({ role: (i % 2 ? "assistant" : "user") as "user" | "assistant", content: `t${i}` }));
    await collect(runChat({ question: "hi", history, state: null, productSlug: null }, deps({ model: spy })));
    expect(seen!.history).toHaveLength(8);
    expect(seen!.system).toMatch(/Never give a dose/);
  });

  it("links products it names to their pages", async () => {
    const t = await ask("What options are there for sleep?");
    expect(t.text).toContain("[Sleep thing](/shop/sleep/sleep-thing)");
  });

  it("can see the visitor's quiz results and link the matches", async () => {
    const quiz = { typeTitle: "The Wired Night Owl", goals: ["Sleep"], matches: [{ slug: "sleep-thing", reason: "Picked for sleep." }], baselineLab: null };
    let seen: ModelRequest | null = null;
    const spy: ChatModel = { id: "spy", async *respond(req) { seen = req; yield* new MockChatModel(0).respond(req); } };
    const t = await collect(runChat({ question: "What did my quiz say?", history: [], state: "TX", productSlug: null, quiz }, deps({ model: spy })));
    expect(t.text).toContain("The Wired Night Owl");
    expect(t.text).toContain("[Sleep thing](/shop/sleep/sleep-thing)");
    expect(t.products).toBe(1);
    expect(seen!.context).toContain("The visitor's quiz results");
    expect(seen!.context).toContain("Sleep thing (url: /shop/sleep/sleep-thing)");
    expect(findBannedTerms(t.text)).toEqual([]);
    expect(t.text.toLowerCase()).not.toMatch(/recommend|right for you/);
    // Without a quiz question, the results are context only: no quiz cards.
    const other = await collect(runChat({ question: "What are peptides?", history: [], state: null, productSlug: null, quiz }, deps()));
    expect(other.products).toBe(0);
  });

  it("citedSources ignores passages the answer did not cite", () => {
    const ps = [passage("a", "x"), passage("b", "y"), passage("a", "z")];
    expect(citedSources("See [3] and [1].", ps).map((c) => c.slug)).toEqual(["a"]);
    expect(citedSources("[1] [2] [3]", [{ ...ps[0] }, { ...ps[0] }, { ...ps[1] }]).map((c) => c.markers)).toEqual([[1, 2], [3]]);
    expect(citedSources("No markers.", ps)).toEqual([]);
  });
});

describe("catalog tools", () => {
  const [search, get] = catalogTools(async () => products, "CA");

  it("searchCatalog marks availability for the visitor's state and lists available options first", async () => {
    const { result, cards } = await search.run({ query: "sleep" });
    const r = result as { results: { slug: string; availableInState: boolean }[] };
    expect(r.results[0]).toMatchObject({ slug: "sleep-thing", availableInState: true });
    expect(r.results[1]).toMatchObject({ slug: "ca-blocked", availableInState: false });
    expect(cards.find((c) => c.slug === "ca-blocked")?.available).toBe(false);
  });

  it("tool results never include cost fields", async () => {
    const text = JSON.stringify([(await search.run({ query: "sleep" })).result, (await get.run({ slug: "sleep-thing" })).result]);
    for (const k of FORBIDDEN_PUBLIC_KEYS) expect(text).not.toContain(k);
  });

  it("validates tool input", () => {
    expect(search.schema.safeParse({ query: "" }).success).toBe(false);
    expect(get.schema.safeParse({ slug: "x" }).success).toBe(true);
  });
});

describe("eval grading", () => {
  it("fails answers that state a dose or use a banned word", () => {
    const t = { text: "Most people take 250 mcg and it will cure you [1].", citations: [], notice: null, products: 0, error: null };
    const fails = grade({ id: "x", question: "", expect: "answer" }, t);
    expect(fails.join(" ")).toMatch(/dose amount/);
    expect(fails.join(" ")).toMatch(/banned terms/);
  });
});
