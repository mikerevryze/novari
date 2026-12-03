"use client";

import { useCallback, useRef, useState } from "react";
import type { ChatEvent, Citation, Notice } from "@/lib/chat/pipeline";
import type { ProductCardData } from "@/lib/chat/tools";
import { isComplete, loadQuiz } from "@/lib/quiz/storage";

export type UiMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations: Citation[];
  products: ProductCardData[];
  notice: Notice | null;
  streaming?: boolean;
};

let n = 0;
const uid = () => `m${Date.now()}-${n++}`;

export function toUi(m: { role: "user" | "assistant"; content: string; citations: Citation[] }): UiMessage {
  return { id: uid(), role: m.role, content: m.content, citations: m.citations, products: [], notice: null };
}

/** Streams answers from POST /api/chat (newline-delimited JSON). */
/** Answers from a quiz finished in this tab, so the chat can talk about the results. */
function finishedQuiz() {
  const q = loadQuiz();
  return q?.done && isComplete(q.answers) ? q.answers : undefined;
}

export type InitialMessage = { role: "user" | "assistant"; content: string; citations: Citation[] };

export function useChat(opts: { initial: InitialMessage[]; threadId: string | null; productSlug: string | null; state: string | null }) {
  const [messages, setMessages] = useState<UiMessage[]>(() => opts.initial.map(toUi));
  const [threadId, setThreadId] = useState(opts.threadId);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);

  const patch = (id: string, f: (m: UiMessage) => UiMessage) => setMessages((ms) => ms.map((m) => (m.id === id ? f(m) : m)));

  const ask = useCallback(
    async (question: string) => {
      const q = question.trim();
      if (!q || busy) return;
      setError(null);
      setBusy(true);
      const history = messages.filter((m) => m.content).map(({ role, content }) => ({ role, content })).slice(-10);
      const user: UiMessage = { ...toUi({ role: "user", content: q, citations: [] }) };
      const reply: UiMessage = { ...toUi({ role: "assistant", content: "", citations: [] }), streaming: true };
      setMessages((ms) => [...ms, user, reply]);
      abort.current = new AbortController();

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ question: q, history, threadId, productSlug: opts.productSlug, state: opts.state, quizAnswers: finishedQuiz() }),
          signal: abort.current.signal,
        });
        if (!res.ok || !res.body) {
          const msg = ((await res.json().catch(() => null)) as { error?: string } | null)?.error;
          throw new Error(msg ?? "Something went wrong. Please try again.");
        }
        const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
        let buf = "";
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          buf += value;
          const lines = buf.split("\n");
          buf = lines.pop() ?? "";
          for (const line of lines) {
            if (!line.trim()) continue;
            const e = JSON.parse(line) as ChatEvent;
            if (e.type === "meta") setThreadId(e.threadId);
            else if (e.type === "text") patch(reply.id, (m) => ({ ...m, content: m.content + e.text }));
            else if (e.type === "products") patch(reply.id, (m) => ({ ...m, products: [...m.products, ...e.items.filter((p) => !m.products.some((x) => x.slug === p.slug))] }));
            else if (e.type === "citations") patch(reply.id, (m) => ({ ...m, citations: e.items }));
            else if (e.type === "notice") patch(reply.id, (m) => ({ ...m, notice: e.notice }));
            else if (e.type === "error") throw new Error(e.message);
          }
        }
        patch(reply.id, (m) => ({ ...m, streaming: false }));
      } catch (err) {
        if ((err as Error).name === "AbortError") {
          patch(reply.id, (m) => ({ ...m, streaming: false }));
          return;
        }
        setError((err as Error).message);
        setMessages((ms) => ms.filter((m) => m.id !== reply.id || m.content));
        patch(reply.id, (m) => ({ ...m, streaming: false }));
      } finally {
        setBusy(false);
      }
    },
    [busy, messages, threadId, opts.productSlug, opts.state],
  );

  const reset = useCallback(() => {
    abort.current?.abort();
    setMessages([]);
    setThreadId(null);
    setError(null);
    setBusy(false);
  }, []);

  /** Stops the answer that's streaming and keeps what arrived so far. */
  const stop = useCallback(() => abort.current?.abort(), []);

  return { messages, busy, error, ask, reset, stop };
}
