import type { ChatTool, ProductCardData } from "./tools";

export type ChatTurn = { role: "user" | "assistant"; content: string };

export type ResolvedQuiz = {
  typeTitle: string | null;
  goals: string[];
  matches: { name: string; href: string; reason: string }[];
  baselineLab: string | null;
  /** True when the question is about the visitor's own quiz. */
  asked: boolean;
};

export type ModelRequest = {
  system: string;
  /** Earlier turns, oldest first. */
  history: ChatTurn[];
  /** Retrieved passages and page context for this question. */
  context: string;
  question: string;
  tools: ChatTool[];
  /** Used by the mock model only. */
  passages: { title: string; heading: string; content: string }[];
  /** The visitor's quiz matches with product names and links, when they have taken the quiz. Used by the mock model. */
  quiz?: ResolvedQuiz | null;
};

export type ModelEvent = { type: "text"; text: string } | { type: "cards"; cards: ProductCardData[] };

/** Any chat backend. The app only depends on this interface. */
export interface ChatModel {
  readonly id: string;
  respond(req: ModelRequest): AsyncIterable<ModelEvent>;
}
