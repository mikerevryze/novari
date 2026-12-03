import { goalsIn } from "../tools";
import type { ChatModel, ModelEvent, ModelRequest } from "../model";

const sentences = (s: string) =>
  s
    .replace(/^- /gm, "")
    .split(/(?<=[.!?])\s+|\n+/)
    .map((x) => x.trim())
    .filter((x) => x && !x.includes("[PLACEHOLDER]"));

/**
 * Offline stand-in for Claude, used when ANTHROPIC_API_KEY is not set.
 * It quotes the top library passages with citations and calls searchCatalog for goal questions,
 * so the full pipeline (retrieval, tools, streaming, citations, safety) can be exercised.
 */
export class MockChatModel implements ChatModel {
  readonly id = "mock";
  constructor(private readonly delayMs = 12) {}

  async *respond(req: ModelRequest): AsyncIterable<ModelEvent> {
    const parts: string[] = [];
    if (req.passages.length) {
      parts.push("Good question. Here's the short version from the Novari library:");
      const points = req.passages.slice(0, 3).flatMap((p, i) => {
        const body = sentences(p.content).slice(0, 2).join(" ");
        if (!body) return [];
        const label = p.heading && p.heading !== "Overview" ? `**${p.heading}.** ` : "";
        return [`- ${label}${body} [${i + 1}]`];
      });
      parts.push(points.join("\n"));
    } else {
      parts.push("The Novari library doesn't cover that yet, so I can't answer it reliably.");
    }

    const goals = goalsIn(req.question);
    const search = req.tools.find((t) => t.name === "searchCatalog");
    if (goals.length && search) {
      const { cards } = await search.run({ query: req.question });
      if (cards.length) {
        parts.push(`A few options people ask about for this goal are below. A provider decides whether any of them fit.`);
        yield { type: "cards", cards: cards.slice(0, 3) };
      }
    }

    parts.push("_Preview answer: the AI isn't connected yet, so this quotes the library directly._");
    for (const word of parts.join("\n\n").split(/(?<=\s)/)) {
      if (this.delayMs) await new Promise((r) => setTimeout(r, this.delayMs));
      yield { type: "text", text: word };
    }
  }
}
