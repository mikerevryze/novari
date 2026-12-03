"use client";

import { useId, useState, useTransition } from "react";
import { saveCheckIn } from "@/app/app/actions";
import { buttonClass } from "@/components/Button";
import { DAY30_QUESTIONS, SCORES, type ScoreKey } from "@/lib/tracker/checkin";

type Props = {
  kind?: "daily" | "day30";
  initial?: Partial<Record<ScoreKey, number>> & { note?: string | null; extra?: Record<string, string> | null };
  submitLabel?: string;
  /** "secondary" when another Dawn button is already on the screen. */
  variant?: "primary" | "secondary";
  onSaved?: () => void;
};

export function CheckInForm({ kind = "daily", initial = {}, submitLabel = "Save check-in", variant = "primary", onSaved }: Props) {
  const [scores, setScores] = useState<Partial<Record<ScoreKey, number>>>(() =>
    Object.fromEntries(SCORES.map((s) => [s.key, initial[s.key]]).filter(([, v]) => v)),
  );
  const [note, setNote] = useState(initial.note ?? "");
  const [extra, setExtra] = useState<Record<string, string>>(initial.extra ?? {});
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  const noteId = useId();
  const complete = SCORES.every((s) => scores[s.key]);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!complete) return setError("Pick a number from 1 to 5 for each.");
        setError(null);
        start(async () => {
          const r = await saveCheckIn({ ...(scores as Record<ScoreKey, number>), note, kind, extra: kind === "day30" ? extra : undefined });
          if (!r.ok) return setError(r.error);
          setSaved(true);
          onSaved?.();
        });
      }}
      className="space-y-5"
    >
      {SCORES.map((s) => (
        <fieldset key={s.key}>
          <legend className="font-medium">{s.label}</legend>
          <div role="radiogroup" aria-label={s.label} className="mt-2 grid grid-cols-5 gap-2">
            {[1, 2, 3, 4, 5].map((n) => {
              const on = scores[s.key] === n;
              return (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  aria-label={`${s.label} ${n}`}
                  onClick={() => {
                    setSaved(false);
                    setScores((x) => ({ ...x, [s.key]: n }));
                  }}
                  className={`min-h-tap rounded-button border font-mono text-lg ${on ? "border-midnight bg-midnight text-paper" : "border-line bg-paper"}`}
                >
                  {n}
                </button>
              );
            })}
          </div>
          <p className="mt-1 flex justify-between text-xs text-slate" aria-hidden="true">
            <span>{s.low}</span>
            <span>{s.high}</span>
          </p>
        </fieldset>
      ))}

      {kind === "day30" &&
        DAY30_QUESTIONS.map((q) => (
          <div key={q.key}>
            <label htmlFor={`${noteId}-${q.key}`} className="font-medium">{q.label}</label>
            <textarea
              id={`${noteId}-${q.key}`}
              rows={3}
              maxLength={2000}
              value={extra[q.key] ?? ""}
              onChange={(e) => setExtra((x) => ({ ...x, [q.key]: e.target.value }))}
              className="mt-2 block w-full rounded-button border border-line bg-paper p-3"
            />
          </div>
        ))}

      <div>
        <label htmlFor={noteId} className="font-medium">Note <span className="font-normal text-slate">(optional)</span></label>
        <input
          id={noteId}
          value={note}
          maxLength={1000}
          onChange={(e) => setNote(e.target.value)}
          className="mt-2 block min-h-tap w-full rounded-button border border-line bg-paper px-4"
        />
      </div>

      {error && <p role="alert" className="text-flare">{error}</p>}
      <div className="flex items-center gap-3">
        <button type="submit" disabled={pending} className={buttonClass(variant, "flex-1 sm:flex-none")}>
          {pending ? "Saving…" : submitLabel}
        </button>
        {saved && <span role="status" className="label text-tide">Saved</span>}
      </div>
    </form>
  );
}
