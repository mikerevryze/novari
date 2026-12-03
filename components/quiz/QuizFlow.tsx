"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { buttonClass } from "@/components/Button";
import { setVisitorState, useVisitorState } from "@/components/catalog/visitor-state";
import { goalLabel, topGoal, visibleQuestions, type Option, type QuizAnswers } from "@/lib/quiz/questions";
import { scoreQuiz, type QuizProduct } from "@/lib/quiz/score";
import { clearQuiz, isComplete, loadQuiz, storeQuiz } from "@/lib/quiz/storage";
import { buildType, novariType } from "@/lib/quiz/type";
import { US_STATES } from "@/lib/states";
import { EmailCapture } from "./EmailCapture";
import { TypeCard } from "./TypeCard";

const pad = (n: number) => String(n).padStart(2, "0");
const EXAMPLE = buildType("wired", "sleep", { drive: 74, recharge: 24, calm: 22 });

export function QuizFlow({ products }: { products: QuizProduct[] }) {
  const router = useRouter();
  const cookieState = useVisitorState();
  // step: -1 intro, 0..n-1 questions, n = "building your type", n+1 = reveal
  const [step, setStep] = useState(-1);
  const [answers, setAnswers] = useState<Partial<QuizAnswers>>({});
  const [restored, setRestored] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);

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

  const questions = visibleQuestions(answers);
  const total = questions.length;
  const outcome = useMemo(() => (isComplete(answers) ? scoreQuiz(answers, products) : null), [answers, products]);
  const type = isComplete(answers) ? novariType(answers) : null;

  // "Building your type" pause, then the reveal.
  useEffect(() => {
    if (step !== total) return;
    const t = setTimeout(() => setStep(total + 1), 1600);
    return () => clearTimeout(t);
  }, [step, total]);

  const finish = (savedEmail?: string) => {
    storeQuiz({ answers, step, done: true, savedEmail });
    router.push(savedEmail ? "/quiz/results?sent=1" : "/quiz/results");
  };

  if (step === -1) return <Intro resume={Object.keys(answers).length > 0} onStart={() => setStep(0)} />;

  if (step === total) {
    return (
      <div className="mx-auto flex min-h-[calc(100dvh-4rem)] max-w-xl flex-col items-center justify-center px-4 text-center" role="status">
        <div className="flex gap-2" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <span key={i} className="size-3 animate-bounce rounded-full bg-dawn" style={{ animationDelay: `${i * 120}ms` }} />
          ))}
        </div>
        <p className="mt-6 font-heading text-2xl font-semibold">Building your type…</p>
        <p className="mt-2 text-slate">Matching {answers.goals?.map(goalLabel).join(", ").toLowerCase()} against what&apos;s available in {US_STATES.find((s) => s.code === answers.state)?.name}.</p>
      </div>
    );
  }

  if (step > total && type && outcome) {
    const n = outcome.results.length;
    return (
      <div className="mx-auto max-w-xl px-4 pb-12 pt-6">
        <p className="label animate-rise text-slate">You are</p>
        <h1 ref={headingRef} tabIndex={-1} className="sr-only">{type.title}</h1>
        <TypeCard type={type} className="animate-rise mt-3" />
        <div className="animate-rise mt-6 rounded-card border border-line bg-paper p-5" style={{ animationDelay: "200ms" }}>
          <h2 className="text-xl">Your {n} {n === 1 ? "match is" : "matches are"} ready.</h2>
          <p className="mt-1 text-slate">Where should we send them? You&apos;ll also be able to share your type with friends.</p>
          <div className="mt-4">
            <EmailCapture answers={answers as QuizAnswers} onSaved={(email) => finish(email)} onSkip={() => finish()} />
          </div>
        </div>
      </div>
    );
  }

  const index = Math.min(step, total - 1);
  const q = questions[index];
  const n = index + 1;
  const back = () => setStep((s) => Math.max(-1, s - 1));
  const next = () => setStep((s) => s + 1);
  const options = q.options?.(answers) ?? [];

  const shell = (body: React.ReactNode, footer?: React.ReactNode) => (
    <div className="mx-auto flex min-h-[calc(100dvh-4rem)] max-w-xl flex-col px-4 pt-3">
      <div className="flex items-center justify-between">
        <button type="button" onClick={back} className="inline-flex min-h-tap items-center gap-1 rounded-button pr-3 font-medium">
          <span aria-hidden="true">←</span> Back
        </button>
        <span className="font-mono text-sm font-medium" aria-label={`Question ${n} of ${total}`}>
          {pad(n)} / {pad(total)}
        </span>
      </div>
      <div className="mt-2 flex gap-1" aria-hidden="true">
        {questions.map((x, i) => (
          <span key={x.id} className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${i < n ? "bg-midnight" : "bg-line"}`} />
        ))}
      </div>
      <div key={q.id} className="animate-rise flex flex-1 flex-col">
        <p className="label mt-8 text-tide">{q.kicker}</p>
        <h1 ref={headingRef} tabIndex={-1} className="mt-2 text-3xl leading-tight outline-none sm:text-4xl">
          {q.title}
        </h1>
        {q.help && <p className="mt-2 text-slate">{q.help}</p>}
        <div className="mt-6 pb-6">{body}</div>
      </div>
      {footer && <div className="sticky bottom-0 -mx-4 bg-gradient-to-t from-mist via-mist to-transparent px-4 pb-6 pt-6">{footer}</div>}
    </div>
  );

  if (q.kind === "state") {
    const value = answers.state ?? cookieState ?? "";
    return shell(
      <>
        <label htmlFor="quiz-state" className="sr-only">State</label>
        <select
          id="quiz-state"
          value={value}
          onChange={(e) => {
            setAnswers((a) => ({ ...a, state: e.target.value }));
            setVisitorState(e.target.value);
          }}
          className="min-h-14 w-full rounded-card border-2 border-line bg-paper px-4 text-lg font-medium focus:border-midnight"
        >
          <option value="" disabled>Choose your state</option>
          {US_STATES.map((s) => (
            <option key={s.code} value={s.code}>{s.name}</option>
          ))}
        </select>
      </>,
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
      </button>,
    );
  }

  if (q.kind === "multi") {
    const selected = (answers[q.id] as string[] | undefined) ?? [];
    const max = q.max ?? options.length;
    const min = q.min ?? 1;
    const toggle = (id: string) => {
      let nextSel: string[];
      if (selected.includes(id)) nextSel = selected.filter((x) => x !== id);
      else if (q.exclusive === id) nextSel = [id];
      else nextSel = [...selected.filter((x) => x !== q.exclusive), id].slice(-max);
      setAnswers((a) => {
        const updated: Partial<QuizAnswers> = { ...a, [q.id]: nextSel };
        // Keep the top goal and its follow-up answers consistent with the goals picked.
        if (q.id === "goals") {
          const goals = nextSel as QuizAnswers["goals"];
          if (!a.primaryGoal || !goals.includes(a.primaryGoal)) updated.primaryGoal = goals[0];
          if (topGoal(updated) !== topGoal(a)) updated.focus = [];
        }
        return updated;
      });
    };
    const label = selected.length === 0 && min === 0 ? "Skip" : selected.length ? `Continue · ${selected.length} picked` : "Continue";
    return shell(
      <div className={q.grid ? "grid grid-cols-2 gap-3" : "space-y-3"}>
        {options.map((o, i) => (
          <Tile key={o.id} option={o} on={selected.includes(o.id)} kind="checkbox" grid={q.grid} index={i} onClick={() => toggle(o.id)} />
        ))}
      </div>,
      <button
        type="button"
        disabled={selected.length < min}
        onClick={() => {
          if (q.id === "focus" && !answers.focus) setAnswers((a) => ({ ...a, focus: [] }));
          next();
        }}
        className={buttonClass("primary", "w-full text-lg")}
      >
        {label}
      </button>,
    );
  }

  const current = answers[q.id] as string | undefined;
  const choose = (id: string) => {
    setAnswers((a) => {
      const updated: Partial<QuizAnswers> = { ...a, [q.id]: id };
      if (q.id === "primaryGoal" && id !== a.primaryGoal) updated.focus = [];
      return updated;
    });
    setTimeout(next, 220);
  };
  return shell(
    <div className="space-y-3" role="radiogroup" aria-label={q.title}>
      {options.map((o, i) => (
        <Tile key={o.id} option={o} on={current === o.id} kind="radio" index={i} onClick={() => choose(o.id)} />
      ))}
    </div>,
  );
}

function Tile({ option, on, kind, grid, index, onClick }: { option: Option; on: boolean; kind: "radio" | "checkbox"; grid?: boolean; index: number; onClick: () => void }) {
  return (
    <button
      type="button"
      role={kind}
      aria-checked={on}
      onClick={onClick}
      style={{ animationDelay: `${index * 40}ms` }}
      className={`animate-rise group relative flex w-full rounded-card border-2 text-left transition-all duration-150 active:scale-[0.98] ${
        grid ? "min-h-28 flex-col justify-between p-4" : "min-h-16 items-center gap-4 px-4 py-3"
      } ${on ? "animate-pop border-midnight bg-midnight text-paper shadow-lg" : "border-line bg-paper hover:-translate-y-0.5 hover:border-midnight hover:shadow-md"}`}
    >
      {grid ? (
        <span aria-hidden="true" className={`font-mono text-xs ${on ? "text-dawn" : "text-slate"}`}>{pad(index + 1)}</span>
      ) : null}
      <span className="flex-1">
        <span className={`block font-semibold ${grid ? "text-lg" : "text-lg"}`}>{option.label}</span>
        {option.hint && <span className={`mt-0.5 block text-sm ${on ? "text-paper/80" : "text-slate"}`}>{option.hint}</span>}
      </span>
      <span
        aria-hidden="true"
        className={`grid size-6 shrink-0 place-items-center border-2 text-sm font-bold transition-colors ${kind === "radio" ? "rounded-full" : "rounded-md"} ${
          grid ? "absolute right-3 top-3" : ""
        } ${on ? "border-dawn bg-dawn text-midnight" : "border-line"}`}
      >
        {on ? "✓" : ""}
      </span>
    </button>
  );
}

function Intro({ resume, onStart }: { resume: boolean; onStart: () => void }) {
  return (
    <div className="surface-dark -mt-px bg-midnight text-paper">
      <div className="mx-auto grid max-w-5xl items-center gap-10 px-4 py-12 md:grid-cols-2 md:py-20">
        <div className="animate-rise">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-dawn">The Novari quiz · 2 minutes</p>
          <h1 className="mt-4 text-5xl leading-[1.02] md:text-6xl">
            What&apos;s your Novari type<span className="text-dawn">?</span>
          </h1>
          <p className="mt-5 text-lg text-paper/85">
            A few quick taps about your goals and your week. Get your type, a short list of options worth talking through with a provider, and a card to send your friends.
          </p>
          <button type="button" onClick={onStart} className={buttonClass("primary", "mt-8 w-full text-lg sm:w-auto sm:px-8")}>
            {resume ? "Pick up where you left off" : "Find my type"}
          </button>
          <ul className="mt-6 space-y-1 text-sm text-paper/70">
            <li>No medical history. That stays with your provider.</li>
            <li>No account needed to see your results.</li>
          </ul>
        </div>
        <div className="animate-rise mx-auto w-full max-w-sm rotate-2" style={{ animationDelay: "150ms" }}>
          <TypeCard type={EXAMPLE} className="shadow-2xl ring-1 ring-paper/10" />
          <p className="mt-3 text-center font-mono text-xs uppercase tracking-widest text-paper/60">Example</p>
        </div>
      </div>
    </div>
  );
}
