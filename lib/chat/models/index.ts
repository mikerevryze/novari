import type { ChatModel } from "../model";
import { AnthropicChatModel } from "./anthropic";
import { MockChatModel } from "./mock";

/**
 * Claude when ANTHROPIC_API_KEY is set (model from ANTHROPIC_MODEL), otherwise the offline mock.
 * CHAT_MODEL=mock forces the mock, for tests.
 */
export function getChatModel(): ChatModel {
  if (process.env.CHAT_MODEL === "mock" || !process.env.ANTHROPIC_API_KEY) return new MockChatModel();
  return new AnthropicChatModel(process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5");
}
