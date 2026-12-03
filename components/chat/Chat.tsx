"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { buttonClass } from "@/components/Button";
import { useVisitorState } from "@/components/catalog/visitor-state";
import { learnCopy as c } from "@/lib/copy/learn";
import { useChat, type InitialMessage, type UiMessage } from "./useChat";

type Props = {
  initial: InitialMessage[];
  threadId: string | null;
  signedIn: boolean;
  product: { slug: string; name: string } | null;
};

export function Chat({ initial, threadId, signedIn, product: initialProduct }: Props) {
  const state = useVisitorState();
  const [product, setProduct] = useState(initialProduct);
  const { messages, busy, error, ask, reset } = useChat({ initial, threadId, productSlug: product?.slug ?? null, state });
  const [input, setInput] = useState("");
  const inputId = useId();
  const noteId = useId();
  const endRef = useRef<HTMLDivElement>(null);
  const last = messages.at(-1);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length, last?.content.length]);

  const submit = (q: string) => {
    if (!q.trim() || busy) return;
    setInput("");
    void ask(q);
  };

  return (
    <div className="flex flex-col gap-4">
      {messages.length === 0 ? (
        <div>
          <p className="label text-slate">Try asking</p>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {(product ? [`What does the research say about ${product.name}?`, "Do I need labs first?", ...c.starters.slice(0, 2)] : c.starters).map((s) => (
              <li key={s}>
                <button type="button" onClick={() => submit(s)} className={buttonClass("ghost", "w-full justify-start text-left font-medium")}>
                  {s}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div role="log" aria-label="Conversation" aria-busy={busy} className="flex flex-col gap-4">
          {messages.map((m) => (
            <Message key={m.id} m={m} />
          ))}
          <div ref={endRef} />
        </div>
      )}

      {error && (
        <p role="alert" className="rounded-card border border-flare bg-paper p-4 text-flare">
          {error}
        </p>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit(input);
        }}
        className="sticky bottom-0 -mx-4 border-t border-line bg-mist px-4 pt-3 pb-4"
      >
        {product && (
          <p className="mb-2 flex items-center gap-2 text-sm">
            <span className="rounded-full border border-line bg-paper px-3 py-1">Asking about {product.name}</span>
            <button type="button" onClick={() => setProduct(null)} className="min-h-tap px-2 text-slate underline underline-offset-4">
              Clear
            </button>
          </p>
        )}
        <label htmlFor={inputId} className="sr-only">
          {c.inputLabel}
        </label>
        <div className="flex gap-2">
          <input
            id={inputId}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            maxLength={1000}
            placeholder={c.placeholder}
            autoComplete="off"
            aria-describedby={noteId}
            className="block min-h-tap w-full min-w-0 rounded-button border border-line bg-paper px-4 text-base"
          />
          <button type="submit" disabled={busy || !input.trim()} className={buttonClass("primary", "shrink-0")}>
            {busy ? "…" : c.send}
          </button>
        </div>
        <div id={noteId} className="mt-2 flex flex-wrap items-center justify-between gap-x-4 text-sm text-slate">
          <p className="font-medium text-midnight">{c.disclaimer}</p>
          <p>{signedIn ? c.savedNote : c.anonNote}</p>
          {messages.length > 0 && (
            <button type="button" onClick={reset} className="min-h-tap underline underline-offset-4">
              {c.newChat}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}

function Message({ m }: { m: UiMessage }) {
  if (m.role === "user") {
    return (
      <div className="ml-auto max-w-[85%] rounded-card bg-midnight px-4 py-3 text-paper">
        <p className="whitespace-pre-wrap">{m.content}</p>
      </div>
    );
  }
  const emergency = m.notice?.kind === "emergency";
  return (
    <article className="max-w-[95%] rounded-card border border-line bg-paper px-4 py-3" aria-label="Answer">
      {m.streaming && !m.content && !m.notice && <p className="text-slate">Searching the library…</p>}
      {m.content && (
        <div className="space-y-3">
          {m.content.split(/\n{2,}/).map((p, i) => (
            <p key={i} className="whitespace-pre-wrap">{p}</p>
          ))}
        </div>
      )}

      {m.products.length > 0 && (
        <section className="mt-4" aria-label={learnCopyOptions}>
          <p className="label text-slate">{learnCopyOptions}</p>
          <ul className="mt-2 grid gap-2">
            {m.products.map((p) => (
              <li key={p.slug}>
                <Link href={p.href} className="block rounded-button border border-line px-3 py-2 hover:bg-mist">
                  <span className="font-medium">{p.name}</span>
                  <span className="block text-sm text-slate">
                    {p.category}
                    {p.available === false ? " · Not available in your state" : ""}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {m.notice && (
        <div
          role={emergency ? "alert" : undefined}
          className={`mt-3 rounded-button border-l-4 bg-mist p-3 ${emergency ? "border-flare font-semibold" : "border-tide"}`}
        >
          <p>{m.notice.text}</p>
          {m.notice.action && (
            <Link href={m.notice.action.href} className="mt-2 inline-flex min-h-tap items-center font-semibold underline underline-offset-4">
              {m.notice.action.label}
            </Link>
          )}
        </div>
      )}

      {m.citations.length > 0 && (
        <section className="mt-4 border-t border-line pt-3" aria-label="Sources">
          <p className="label text-slate">Sources</p>
          <ol className="mt-1 space-y-1 text-sm">
            {m.citations.map((s) => (
              <li key={s.slug}>
                <Link href={s.href} className="underline underline-offset-4">
                  {s.title}
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}
    </article>
  );
}

const learnCopyOptions = c.options;
