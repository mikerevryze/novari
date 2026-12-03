import Anthropic from "@anthropic-ai/sdk";
import type { ChatModel, ModelEvent, ModelRequest } from "../model";
import type { ChatTool } from "../tools";
import { z } from "zod";

const MAX_TOOL_ROUNDS = 4;

/**
 * Claude via the Anthropic TypeScript SDK: streaming Messages API with a manual tool loop.
 * The model ID comes from ANTHROPIC_MODEL. Refusals fall back server-side ("default" routing).
 */
export class AnthropicChatModel implements ChatModel {
  readonly id: string;
  private readonly client: Anthropic;

  constructor(model: string, client = new Anthropic()) {
    this.id = model;
    this.client = client;
  }

  async *respond(req: ModelRequest): AsyncIterable<ModelEvent> {
    const tools: Anthropic.Beta.BetaTool[] = req.tools.map((t) => ({
      name: t.name,
      description: t.description,
      input_schema: z.toJSONSchema(t.schema) as Anthropic.Beta.BetaTool.InputSchema,
      eager_input_streaming: true,
    }));
    const messages: Anthropic.Beta.BetaMessageParam[] = [
      ...req.history.map((m) => ({ role: m.role, content: m.content })),
      {
        role: "user",
        content: [
          { type: "text", text: req.context },
          { type: "text", text: `Visitor question: ${req.question}` },
        ],
      },
    ];

    let retries = 0;
    for (let round = 0; round <= MAX_TOOL_ROUNDS; round++) {
      const stream = this.client.beta.messages.stream({
        model: this.id,
        max_tokens: 4000,
        output_config: { effort: "low" },
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        system: [{ type: "text", text: req.system, cache_control: { type: "ephemeral" } }],
        tools,
        messages,
      });

      const queued: string[] = [];
      stream.on("text", (delta) => queued.push(delta));
      let done = false;
      let failure: unknown = null;
      const finished = stream.finalMessage().then(
        (m) => ((done = true), m),
        (e) => ((done = true), (failure = e), null),
      );
      // Relay text deltas as they arrive.
      while (!done || queued.length) {
        if (queued.length) yield { type: "text", text: queued.splice(0).join("") };
        else await new Promise((r) => setTimeout(r, 15));
      }
      const message = await finished;
      if (!message) {
        // Unparseable tool input or a dropped connection: re-issue the turn. API errors are rethrown.
        if (failure instanceof Anthropic.APIError || retries++ >= 2) throw failure;
        round--;
        continue;
      }
      retries = 0;

      if (message.stop_reason !== "tool_use") return; // end_turn, max_tokens, refusal
      const uses = message.content.filter((b): b is Anthropic.Beta.BetaToolUseBlock => b.type === "tool_use");
      messages.push({ role: "assistant", content: message.content });
      const results: Anthropic.Beta.BetaToolResultBlockParam[] = [];
      for (const use of uses) {
        const tool = req.tools.find((t: ChatTool) => t.name === use.name);
        const parsed = tool?.schema.safeParse(use.input);
        if (!tool || !parsed?.success) {
          results.push({ type: "tool_result", tool_use_id: use.id, is_error: true, content: "INVALID_INPUT: check the tool schema and try again." });
          continue;
        }
        try {
          const { result, cards } = await tool.run(parsed.data);
          if (cards.length) yield { type: "cards", cards };
          results.push({ type: "tool_result", tool_use_id: use.id, content: JSON.stringify(result) });
        } catch {
          results.push({ type: "tool_result", tool_use_id: use.id, is_error: true, content: "The catalog is unavailable right now." });
        }
      }
      messages.push({ role: "user", content: results });
    }
  }
}
