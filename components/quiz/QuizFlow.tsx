"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { buttonClass } from "@/components/Button";
import { setVisitorState, useVisitorState } from "@/components/catalog/visitor-state";
import { goalLabel, QUESTIONS, type QuizAnswers } from "@/lib/quiz/questions";
import { scoreQuiz, type QuizProduct } from "@/lib/quiz/score";
import { clearQuiz, isComplete, loadQuiz, storeQuiz } from "@/lib/quiz/storage";
import { US_STATES } from "@/lib/states";
import { EmailCapture } from "./EmailCapture";

const TOTAL = QUESTIONS.length;
const pad = (n: number) => String(n).padStart(2, "0");

export function QuizFlow({ products }: { products: QuizProduct[] }) {
  const router = useRouter();
  const cookieState = useVisitorState();
  // step: -1 intro, 0..TOTAL-1 questions, TOTAL email capture
  const [step, setStep] = useState(-1);
  const [answers, setAnswers] = useState<Partial<QuizAnswers>>({});
  const [restored, setRestored] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);

  // Restore an in-progress quiz after a refresh. A finished quiz or ?retake starts fresh.
  useEffect(() => {
    const saved = loadQuiz();
    const retake = new URLSearchParams(window.location.search).has("retake");
    if (retake || saved?.done) clearQuiz();
    else if (saved) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time restore from sessionStorage
      setAnswers(saved.answers);
      setStep(saved.step);
    }
    setRestored(true);
  }, []);

  useEffect(() => {
    if (restored) storeQuiz({ answers, step });
  }, [answers, step, restored]);

  useEffect(() => {
    if (step >= 0) headingRef.current?.focus();
  }, [step]);

  const finish = (savedEmail?: string) => {
    storeQuiz({ answers, step, done: true, savedEmail });
    router.push(savedEmail ? "/quiz/results?sent=1" : "/quiz/results");
  };

  const outcome = useMemo(() => (isComplete(answers) ? scoreQuiz(answers, products) : null), [answers, products]);

  if (step === -1) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <p className="label text-slate">{pad(TOTAL)} questions · 2 minutes</p>
        <h1 className="mt-3 text-4xl leading-tight">Find what is worth discussing with a provider.</h1>
        <p className="mt-4 text-lg text-slate">
          Tell us your goals and how you like to take things. You see up to 3 options that fit, filtered for your state.
        </p>
        <ul className="mt-6 space-y-2 text-slate">
          <li>· No medical history here. That stays with your provider.</li>
          <li>· No account needed to see your results.</li>
        </ul>
        <button type="button" onClick={() => setStep(0)} className={buttonClass("primary", "mt-8 w-full text-lg sm:w-auto")}>
          {Object.keys(answers).length ? "Pick up where you left off" : "Start the quiz"}
        </button>
      </div>
    );
  }

  const back = () => setStep((s) => Math.max(-1, s - 1));
  const shell = (title: string, help: string | undefined, body: React.ReactNode, n: number | null) => (
    <div className="mx-auto flex min-h-[calc(100dvh-4rem)] max-w-xl flex-col px-4 pb-10 pt-4">
      <div className="flex items-center justify-between">
        <button type="button" onClick={back} className="inline-flex min-h-tap items-center gap-1 rounded-button pr-3 font-medium">
          <span aria-hidden="true">←</span> Back
        </button>
        <span className="font-mono font-medium" aria-label={n ? `Question ${n} of ${TOTAL}` : "Last step"}>
          {n ? `${pad(n)} / ${pad(TOTAL)}` : "Done"}
        </span>
      </div>
      <div className="mt-2 h-1 overflow-hidden rounded-full bg-line" aria-hidden="true">
        <div className="h-full bg-midnight transition-[width]" style={{ width: `${((n ?? TOTAL) / TOTAL) * 100}%` }} />
      </div>
      <h1 ref={headingRef} tabIndex={-1} className="mt-8 text-3xl leading-tight outline-none">
        {title}
      </h1>
      {help && <p className="mt-2 text-slate">{help}</p>}
      <div className="mt-6">{body}</div>
    </div>
  );

  // Email capture
  if (step >= TOTAL && isComplete(answers) && outcome) {
    const n = outcome.results.length;
    return shell(
      `Your ${n} ${n === 1 ? "match is" : "matches are"} ready.`,
      undefined,
      <div className="space-y-6">
        <div className="rounded-card border border-line bg-paper p-5">
          <p className="label text-slate">Matched for</p>
          <p className="mt-1 font-heading text-lg font-semibold">
            {outcome.goalTags.map(goalLabel).join(" + ")} · {US_STATES.find((s) => s.code === answers.state)?.name}
          </p>
          <p className="mt-2 text-slate">Save them to a free account and get a copy by email. It takes 10 seconds.</p>
        </div>
        <EmailCapture answers={answers} onSaved={(email) => finish(email)} onSkip={() => finish()} />
      </div>,
      null,
    );
  }

  const q = QUESTIONS[Math.min(step, TOTAL - 1)];
  const n = Math.min(step, TOTAL - 1) + 1;
  const next = () => setStep((s) => s + 1);
  const choose = (id: string) => {
    setAnswers((a) => ({ ...a, [q.id]: id }));
    setTimeout(next, 160);
  };

  if (q.kind === "state") {
    const value = answers.state ?? cookieState ?? "";
    return shell(
      q.title,
      q.help,
      <div className="space-y-4">
        <label htmlFor="quiz-state" className="sr-only">State</label>
        <select
          id="quiz-state"
          value={value}
          onChange={(e) => {
            setAnswers((a) => ({ ...a, state: e.target.value }));
            setVisitorState(e.target.value);
          }}
          className="min-h-tap w-full rounded-button border border-line bg-paper px-4 text-lg"
        >
          <option value="" disabled>Choose your state</option>
          {US_STATES.map((s) => (
            <option key={s.code} value={s.code}>{s.name}</option>
          ))}
        </select>
        <button
          type="button"
          disabled={!value}
          onClick={() => {
            setAnswers((a) => ({ ...a, state: value }));
            setVisitorState(value);
            next();
          }}
          className={buttonClass("primary", "w-full text-lg")}
        >
          Continue
        </button>
      </div>,
      n,
    );
  }

  if (q.kind === "multi") {
    const selected = (answers[q.id] as string[] | undefined) ?? [];
    const toggle = (id: string) => {
      const set = new Set(selected);
      if (set.has(id)) {
        set.delete(id);
      } else if (id === "none") {
        set.clear();
        set.add("none");
      } else {
        set.delete("none");
        set.add(id);
      }
      setAnswers((a) => ({ ...a, [q.id]: [...set] }));
    };
    return shell(
      q.title,
      q.help,
      <div className="space-y-3">
        {q.options!.map((o) => {
          const on = selected.includes(o.id);
          return (
            <button
              key={o.id}
              type="button"
              role="checkbox"
              aria-checked={on}
              onClick={() => toggle(o.id)}
              className={`flex min-h-tap w-full items-center gap-3 rounded-button border px-4 py-3 text-left text-lg font-medium transition-colors ${
                on ? "border-midnight bg-midnight text-paper" : "border-line bg-paper hover:border-midnight"
              }`}
            >
              <span aria-hidden="true" className={`grid size-5 shrink-0 place-items-center rounded border-2 ${on ? "border-paper" : "border-midnight"}`}>
                {on ? "✓" : ""}
              </span>
              {o.label}
            </button>
          );
        })}
        <button type="button" disabled={!selected.length} onClick={next} className={buttonClass("primary", "mt-3 w-full text-lg")}>
          See my results
        </button>
      </div>,
      n,
    );
  }

  const options = q.id === "secondaryGoal" ? q.options!.filter((o) => o.id !== answers.goal) : q.options!;
  const current = answers[q.id] as string | undefined;
  return shell(
    q.title,
    q.help,
    <div className="space-y-3" role="radiogroup" aria-label={q.title}>
      {options.map((o) => {
        const on = current === o.id;
        return (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => choose(o.id)}
            className={`flex min-h-tap w-full flex-col justify-center rounded-button border px-4 py-3 text-left transition-colors ${
              on ? "border-midnight bg-midnight text-paper" : "border-line bg-paper hover:border-midnight"
            }`}
          >
            <span className="text-lg font-medium">{o.label}</span>
            {o.hint && <span className={`text-sm ${on ? "text-paper/80" : "text-slate"}`}>{o.hint}</span>}
          </button>
        );
      })}
    </div>,
    n,
  );
}
