/**
 * Ask Novari request pipeline: safety routing -> retrieval -> model (with catalog tools) -> citations.
 * Pure orchestration with injected dependencies, so it runs the same in the API route, the eval
 * script and unit tests.
 */
import type { PublicProduct } from "@/lib/catalog/public";
import type { ChatModel, ChatTurn, ResolvedQuiz } from "./model";
import { contextBlock, SYSTEM_PROMPT } from "./prompt";
import type { Passage } from "./retrieve";
import { classifyQuestion, SAFETY_COPY, type SafetyRoute } from "./safety";
import { asksAboutQuiz, type QuizContext } from "./quiz-context";
import { catalogTools, productHref, toCard, type ProductCardData } from "./tools";

export type Citation = { slug: string; title: string; href: string; /** The [n] markers in the answer that point to this source. */ markers?: number[] };
export type Notice = {
  kind: "emergency" | "provider";
  text: string;
  action?: { label: string; href: string };
};

export type ChatEvent =
  | { type: "meta"; threadId: string | null; model: string }
  | { type: "text"; text: string }
  | { type: "products"; items: ProductCardData[] }
  | { type: "citations"; items: Citation[] }
  | { type: "notice"; notice: Notice }
  | { type: "done" }
  | { type: "error"; message: string };

export type ChatInput = {
  question: string;
  history: ChatTurn[];
  state: string | null;
  productSlug: string | null;
  /** The visitor's latest quiz result, if any. */
  quiz?: QuizContext | null;
};

export type ChatDeps = {
  model: ChatModel;
  retrieve: (query: string) => Promise<Passage[]>;
  loadProducts: () => Promise<PublicProduct[]>;
};

export const articleHref = (slug: string) => `/learn/${slug}`;

/** Library passages actually cited in the answer, as [n] markers, deduplicated by document. */
export function citedSources(text: string, passages: Passage[]): Citation[] {
  const used = new Set([...text.matchAll(/\[(\d+)\]/g)].map((m) => Number(m[1]) - 1));
  const out: Citation[] = [];
  passages.forEach((p, i) => {
    if (!used.has(i)) return;
    const seen = out.find((c) => c.slug === p.slug);
    if (seen) seen.markers!.push(i + 1);
    else out.push({ slug: p.slug, title: p.title, href: articleHref(p.slug), markers: [i + 1] });
  });
  return out;
}

function intakeAction(product: PublicProduct | null) {
  return product
    ? { label: "Start an intake", href: `/intake?sku=${encodeURIComponent(product.slug)}` }
    : { label: "Take the 2-minute quiz", href: "/quiz" };
}

export async function* runChat(input: ChatInput, deps: ChatDeps): AsyncGenerator<ChatEvent> {
  const route: SafetyRoute = classifyQuestion(input.question);

  if (route === "emergency") {
    yield { type: "notice", notice: { kind: "emergency", text: SAFETY_COPY.emergency } };
    yield { type: "done" };
    return;
  }
  if (route === "sourcing") {
    yield { type: "text", text: SAFETY_COPY.sourcing };
    yield { type: "citations", items: [{ slug: "how-novari-works", title: "How Novari works", href: articleHref("how-novari-works") }] };
    yield { type: "done" };
    return;
  }

  const all = await deps.loadProducts();
  const product = input.productSlug ? (all.find((p) => p.slug === input.productSlug) ?? null) : null;

  // Quiz matches with names and links, so the answer can refer to and link them.
  let quiz: ResolvedQuiz | null = null;
  if (input.quiz) {
    const matched = input.quiz.matches.flatMap((m) => {
      const p = all.find((x) => x.slug === m.slug);
      return p ? [{ product: p, reason: m.reason }] : [];
    });
    quiz = {
      typeTitle: input.quiz.typeTitle,
      goals: input.quiz.goals,
      matches: matched.map(({ product: p, reason }) => ({ name: p.name, href: productHref(p), reason })),
      baselineLab: input.quiz.baselineLab,
      asked: asksAboutQuiz(input.question),
    };
    if (quiz.asked && matched.length) yield { type: "products", items: matched.map(({ product: p }) => toCard(p, input.state)) };
  }
  // Product context helps retrieval for short follow-ups like "what does the research say?"
  const passages = await deps.retrieve(product ? `${product.name}. ${input.question}` : input.question);
  const tools = catalogTools(deps.loadProducts, input.state);

  let text = "";
  for await (const ev of deps.model.respond({
    system: SYSTEM_PROMPT,
    history: input.history.slice(-8),
    context: contextBlock(passages, { productName: product?.name, productHref: product ? productHref(product) : null, state: input.state, route, quiz }),
    question: input.question,
    tools,
    passages,
    quiz,
  })) {
    if (ev.type === "text") {
      text += ev.text;
      yield { type: "text", text: ev.text };
    } else if (ev.cards.length) {
      yield { type: "products", items: ev.cards };
    }
  }

  const citations = citedSources(text, passages);
  if (citations.length) yield { type: "citations", items: citations };
  if (route) yield { type: "notice", notice: { kind: "provider", text: SAFETY_COPY.provider[route], action: intakeAction(product) } };
  yield { type: "done" };
}
