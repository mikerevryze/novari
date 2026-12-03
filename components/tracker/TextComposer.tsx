"use client";

import { useId, useState, useTransition } from "react";
import { sendTestText, textMeNow } from "@/app/app/texts/actions";
import { buttonClass } from "@/components/Button";

const QUICK = [
  { body: "1", label: "1 · taken" },
  { body: "2", label: "2 · skipped" },
  { body: "4 3 5 4 2", label: "4 3 5 4 2 · check-in" },
  { body: "HELP", label: "HELP" },
];

export function TextComposer() {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const id = useId();
  const run = (fn: () => Promise<{ ok: true } | { ok: false; error: string }>, after?: () => void) => {
    setError(null);
    start(async () => {
      const r = await fn();
      if (!r.ok) return setError(r.error);
      after?.();
    });
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2">
        <button type="button" disabled={pending} onClick={() => run(() => textMeNow("dose"))} className={buttonClass("ghost", "text-sm")}>
          Text me a dose reminder
        </button>
        <button type="button" disabled={pending} onClick={() => run(() => textMeNow("check_in"))} className={buttonClass("ghost", "text-sm")}>
          Text me a check-in
        </button>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(() => sendTestText(text), () => setText(""));
        }}
        className="space-y-3"
      >
        <div role="group" aria-label="Quick replies" className="flex flex-wrap gap-2">
          {QUICK.map((q) => (
            <button key={q.body} type="button" onClick={() => setText(q.body)} className="min-h-tap rounded-full border border-line bg-paper px-4 font-mono text-sm">
              {q.label}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <label htmlFor={id} className="sr-only">Reply as a text</label>
          <input
            id={id}
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={500}
            autoComplete="off"
            placeholder="Text message"
            className="block min-h-tap w-full rounded-full border border-line bg-paper px-4"
          />
          <button type="submit" disabled={pending || !text.trim()} className={buttonClass("primary", "shrink-0 rounded-full")}>
            Send
          </button>
        </div>
        {error && <p role="alert" className="text-flare">{error}</p>}
      </form>
    </div>
  );
}
