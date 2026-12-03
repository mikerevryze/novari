"use client";

import Link from "next/link";
import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { useVisitorState } from "@/components/catalog/visitor-state";
import { LogoMark } from "@/components/Logo";
import { learnCopy as c } from "@/lib/copy/learn";
import { isComplete, loadQuiz } from "@/lib/quiz/storage";
import { useChat, type InitialMessage, type UiMessage } from "./useChat";

type Props = {
  initial: InitialMessage[];
  threadId: string | null;
  signedIn: boolean;
  product: { slug: string; name: string } | null;
  library?: { slug: string; title: string; summary: string }[];
  /** A member with a saved quiz result. Visitors who finished the quiz in this tab are detected in the browser. */
  hasSavedQuiz?: boolean;
};

const QUIZ_STARTER = "What did my quiz say?";
const noopSubscribe = () => () => {};

/** Ask Novari: a full-height chat in the style people know from ChatGPT and Claude. */
export function Chat({ initial, threadId, signedIn, product: initialProduct, library = [], hasSavedQuiz = false }: Props) {
  const state = useVisitorState();
  const [product, setProduct] = useState(initialProduct);
  const { messages, busy, error, ask, reset, stop } = useChat({ initial, threadId, productSlug: product?.slug ?? null, state });
  const [input, setInput] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const last = messages.at(-1);
  const empty = messages.length === 0;

  useEffect(() => {
    if (!empty) endRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [empty, messages.length, last?.content.length, last?.products.length, last?.citations.length]);

  const submit = (q: string) => {
    if (!q.trim() || busy) return;
    setInput("");
    void ask(q);
  };

  const quizInTab = useSyncExternalStore(noopSubscribe, () => {
    const q = loadQuiz();
    return !!(q?.done && isComplete(q.answers));
  }, () => false);
  const base = product ? [`What does the research say about ${product.name}?`, "Do I need labs first?", ...c.starters.slice(0, 2)] : c.starters;
  const starters = hasSavedQuiz || quizInTab ? [QUIZ_STARTER, ...base.slice(0, 3)] : base;

  const composer = (
    <Composer
      value={input}
      onChange={setInput}
      onSubmit={() => submit(input)}
      onStop={stop}
      busy={busy}
      big={empty}
      chip={
        product ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-mist py-1 pl-3 pr-1 text-sm">
            Asking about {product.name}
            <button type="button" onClick={() => setProduct(null)} aria-label="Clear product" className="grid size-7 place-items-center rounded-full hover:bg-line">
              ×
            </button>
          </span>
        ) : null
      }
    />
  );

  if (empty) {
    return (
      <div className="mx-auto flex min-h-[calc(100dvh-4rem)] max-w-3xl flex-col px-4">
        <div className="flex flex-1 flex-col justify-center py-10">
          <div className="animate-rise text-center">
            <LogoMark size={44} className="mx-auto" />
            <h1 className="mt-5 text-4xl md:text-5xl">{c.title}</h1>
            <p className="mx-auto mt-3 max-w-lg text-slate">{c.intro}</p>
          </div>
          <div className="animate-rise mt-8" style={{ animationDelay: "80ms" }}>
            {composer}
            <Footnote signedIn={signedIn} />
          </div>
          <ul className="animate-rise mt-6 grid gap-2 sm:grid-cols-2" style={{ animationDelay: "160ms" }} aria-label="Try asking">
            {starters.map((s) => (
              <li key={s}>
                <button
                  type="button"
                  onClick={() => submit(s)}
                  className="flex min-h-tap w-full items-center rounded-card border border-line bg-paper px-4 py-3 text-left font-medium transition hover:-translate-y-0.5 hover:border-midnight hover:shadow-md"
                >
                  {s}
                </button>
              </li>
            ))}
          </ul>
        </div>
        {library.length > 0 && (
          <section aria-labelledby="library-heading" className="border-t border-line py-8">
            <h2 id="library-heading" className="label text-slate">{c.libraryHeading}</h2>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {library.map((a) => (
                <li key={a.slug}>
                  <Link href={`/learn/${a.slug}`} className="block h-full rounded-card px-3 py-3 hover:bg-paper">
                    <span className="font-medium">{a.title}</span>
                    <span className="mt-1 line-clamp-2 block text-sm text-slate">{a.summary}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-4rem)] max-w-3xl flex-col px-4">
      <div className="flex items-center justify-between py-3">
        <h1 className="font-heading text-base font-semibold">{c.title}</h1>
        <button type="button" onClick={reset} className="inline-flex min-h-tap items-center gap-2 rounded-full px-3 text-sm font-medium hover:bg-paper">
          <span aria-hidden="true" className="text-lg leading-none">+</span> {c.newChat}
        </button>
      </div>
      <div role="log" aria-label="Conversation" aria-busy={busy} className="flex flex-1 flex-col gap-8 pb-6 pt-2">
        {messages.map((m) => (m.role === "user" ? <UserMessage key={m.id} m={m} /> : <Answer key={m.id} m={m} />))}
        {error && (
          <p role="alert" className="rounded-card border border-flare bg-paper p-4 text-flare">
            {error}
          </p>
        )}
        <div ref={endRef} />
      </div>
      <div className="sticky bottom-0 -mx-4 bg-gradient-to-t from-mist from-70% to-transparent px-4 pb-4 pt-6">
        {composer}
        <Footnote signedIn={signedIn} />
      </div>
    </div>
  );
}

function Footnote({ signedIn }: { signedIn: boolean }) {
  return (
    <div className="mt-2 flex flex-wrap justify-center gap-x-3 text-center text-xs text-slate">
      <p className="font-medium text-midnight">{c.disclaimer}</p>
      <p>{signedIn ? c.savedNote : c.anonNote}</p>
    </div>
  );
}

function Composer({
  value, onChange, onSubmit, onStop, busy, big, chip,
}: { value: string; onChange: (v: string) => void; onSubmit: () => void; onStop: () => void; busy: boolean; big: boolean; chip: ReactNode }) {
  const id = useId();
  const ref = useRef<HTMLTextAreaElement>(null);
  // Grow with the text, up to about 8 lines.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 220)}px`;
  }, [value]);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      className="rounded-[28px] border border-line bg-paper p-2 shadow-[0_8px_30px_rgba(20,23,58,0.08)] transition focus-within:border-midnight"
    >
      {chip && <div className="px-2 pt-1">{chip}</div>}
      <div className="flex items-end gap-2">
        <label htmlFor={id} className="sr-only">{c.inputLabel}</label>
        <textarea
          id={id}
          ref={ref}
          rows={1}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              onSubmit();
            }
          }}
          maxLength={1000}
          placeholder={c.placeholder}
          className={`block w-full resize-none bg-transparent px-3 py-3 outline-none placeholder:text-slate ${big ? "min-h-20 text-lg" : "text-base"}`}
        />
        {busy ? (
          <button type="button" onClick={onStop} aria-label="Stop answering" className="grid size-11 shrink-0 place-items-center rounded-full bg-midnight text-paper">
            <span aria-hidden="true" className="size-3.5 rounded-sm bg-paper" />
          </button>
        ) : (
          <button
            type="submit"
            aria-label={c.send}
            disabled={!value.trim()}
            className="grid size-11 shrink-0 place-items-center rounded-full bg-dawn text-midnight transition hover:brightness-95 disabled:bg-line disabled:text-slate"
          >
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 19V5M5 12l7-7 7 7" />
            </svg>
          </button>
        )}
      </div>
    </form>
  );
}

function UserMessage({ m }: { m: UiMessage }) {
  return (
    <div className="animate-rise flex justify-end">
      <p className="max-w-[85%] whitespace-pre-wrap rounded-3xl bg-paper px-5 py-3 shadow-sm">{m.content}</p>
    </div>
  );
}

function Answer({ m }: { m: UiMessage }) {
  const emergency = m.notice?.kind === "emergency";
  const [copied, setCopied] = useState(false);
  const thinking = m.streaming && !m.content && !m.notice;
  return (
    <article className="animate-rise flex gap-3" aria-label="Answer">
      <div className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-paper shadow-sm">
        <LogoMark size={18} />
      </div>
      <div className="min-w-0 flex-1 space-y-4">
        {thinking && (
          <p className="flex items-center gap-2 pt-1 text-slate">
            <span className="flex gap-1" aria-hidden="true">
              {[0, 1, 2].map((i) => (
                <span key={i} className="size-1.5 animate-bounce rounded-full bg-slate" style={{ animationDelay: `${i * 120}ms` }} />
              ))}
            </span>
            Searching the library…
          </p>
        )}

        {m.content && (
          <div className="leading-relaxed">
            <ChatText text={m.content} citations={m.citations} />
            {m.streaming && <span aria-hidden="true" className="ml-0.5 inline-block h-4 w-2 animate-pulse rounded-sm bg-midnight align-middle" />}
          </div>
        )}

        {m.notice && (
          <div role={emergency ? "alert" : undefined} className={`rounded-card border-l-4 bg-paper p-4 ${emergency ? "border-flare font-semibold" : "border-tide"}`}>
            <p>{m.notice.text}</p>
            {m.notice.action && (
              <Link href={m.notice.action.href} className="mt-2 inline-flex min-h-tap items-center font-semibold underline underline-offset-4">
                {m.notice.action.label}
              </Link>
            )}
          </div>
        )}

        {m.products.length > 0 && (
          <section aria-label={c.options}>
            <p className="label text-slate">{c.options}</p>
            <ul className="-mx-1 mt-2 flex snap-x gap-2 overflow-x-auto px-1 pb-2">
              {m.products.map((p) => (
                <li key={p.slug} className="w-56 shrink-0 snap-start">
                  <Link href={p.href} className="flex h-full flex-col rounded-card border border-line bg-paper p-4 transition hover:-translate-y-0.5 hover:border-midnight hover:shadow-md">
                    <span className="font-semibold">{p.name}</span>
                    <span className="mt-1 text-sm text-slate">
                      {p.category}
                      {p.available === false ? " · Not available in your state" : ""}
                    </span>
                    <span className="mt-auto pt-3 text-sm font-medium">View details →</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {m.citations.length > 0 && (
          <section aria-label={c.sources}>
            <p className="sr-only">{c.sources}</p>
            <ol className="flex flex-wrap gap-2">
              {m.citations.map((s, i) => (
                <li key={s.slug}>
                  <Link href={s.href} className="inline-flex min-h-9 items-center gap-2 rounded-full border border-line bg-paper py-1 pl-1 pr-3 text-sm hover:border-midnight">
                    <span className="grid size-6 place-items-center rounded-full bg-mist font-mono text-xs">{i + 1}</span>
                    {s.title}
                  </Link>
                </li>
              ))}
            </ol>
          </section>
        )}

        {!m.streaming && m.content && (
          <button
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(m.content);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              } catch {}
            }}
            className="inline-flex min-h-9 items-center rounded-full px-2 text-sm text-slate hover:bg-paper hover:text-midnight"
          >
            {copied ? "Copied" : "Copy"}
          </button>
        )}
      </div>
    </article>
  );
}

/** Light markdown for answers: paragraphs, "-" and "1." lists, **bold**, _italic_, links, and [n] source markers. */
function ChatText({ text, citations }: { text: string; citations: UiMessage["citations"] }) {
  const blocks = text.trim().split(/\n{2,}/);
  return (
    <div className="space-y-3">
      {blocks.map((b, i) => {
        const lines = b.split("\n").filter(Boolean);
        if (lines.length && lines.every((l) => /^\s*[-*]\s/.test(l)))
          return (
            <ul key={i} className="list-disc space-y-2 pl-5 marker:text-slate">
              {lines.map((l, j) => <li key={j}>{inline(l.replace(/^\s*[-*]\s/, ""), citations)}</li>)}
            </ul>
          );
        if (lines.length && lines.every((l) => /^\s*\d+[.)]\s/.test(l)))
          return (
            <ol key={i} className="list-decimal space-y-2 pl-5 marker:text-slate">
              {lines.map((l, j) => <li key={j}>{inline(l.replace(/^\s*\d+[.)]\s/, ""), citations)}</li>)}
            </ol>
          );
        return <p key={i} className="whitespace-pre-wrap">{inline(b, citations)}</p>;
      })}
    </div>
  );
}

function inline(text: string, citations: UiMessage["citations"]): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\*\*(.+?)\*\*|(?<![\w])_(.+?)_(?![\w])|\[(.+?)\]\((\/[^)\s]*|https?:\/\/[^)\s]+)\)|\[(\d+)\]/g;
  let last = 0;
  for (const m of text.matchAll(re)) {
    const at = m.index ?? 0;
    if (at > last) out.push(text.slice(last, at));
    if (m[1]) out.push(<strong key={at} className="font-semibold">{m[1]}</strong>);
    else if (m[2]) out.push(<em key={at} className="text-slate">{m[2]}</em>);
    else if (m[4]) {
      out.push(
        m[4].startsWith("/") ? (
          <Link key={at} href={m[4]} className="underline underline-offset-4">{m[3]}</Link>
        ) : (
          <a key={at} href={m[4]} rel="noopener noreferrer" className="underline underline-offset-4">{m[3]}</a>
        ),
      );
    } else if (m[5]) {
      // [n] numbers passages; several passages can come from one source, so show the source's number.
      const n = Number(m[5]);
      const idx = citations.some((c) => c.markers) ? citations.findIndex((c) => c.markers?.includes(n)) : n - 1;
      const src = citations[idx];
      if (src)
        out.push(
          <Link key={at} href={src.href} title={src.title} className="mx-0.5 inline-grid size-5 place-items-center rounded-full bg-paper align-text-top font-mono text-[11px] no-underline shadow-sm hover:bg-midnight hover:text-paper">
            {idx + 1}
          </Link>,
        );
      else if (!citations.length) out.push(<span key={at}>[{m[5]}]</span>);
      // A marker without a known source while sources exist is dropped rather than shown raw.
    }
    last = at + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}
