"use client";

import { useInView, useReducedMotion } from "motion/react";
import Link from "next/link";
import { ArrowIcon } from "@/components/Button";
import { useEffect, useRef, useState } from "react";
import { LogoMark } from "@/components/Logo";
import { askPreview as c } from "@/lib/copy/home";

/** A chat that plays itself when it scrolls into view: the question, typing dots, then the answer types out. */
export function ChatPreview() {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once: true, margin: "0px 0px -20% 0px" });
  const reduce = useReducedMotion();
  const [typed, setTyped] = useState(0);
  const [playing, setStage] = useState<"idle" | "asked" | "typing" | "done">("idle");
  // With reduced motion, show the finished exchange as soon as it is in view.
  const stage = reduce && seen ? "done" : playing;

  useEffect(() => {
    if (!seen || reduce) return;
    const timers = [setTimeout(() => setStage("asked"), 200), setTimeout(() => setStage("typing"), 1300)];
    return () => timers.forEach(clearTimeout);
  }, [seen, reduce]);

  useEffect(() => {
    if (playing !== "typing") return;
    const t = setInterval(() => {
      setTyped((n) => {
        if (n >= c.answer.length) {
          clearInterval(t);
          setStage("done");
          return n;
        }
        return Math.min(c.answer.length, n + 3);
      });
    }, 24);
    return () => clearInterval(t);
  }, [playing]);

  const shown = stage === "done" ? c.answer : c.answer.slice(0, typed);
  return (
    <div ref={ref} className="rounded-[28px] bg-cream p-4 shadow-[0_30px_60px_-30px_rgb(20_23_58/0.45)] ring-1 ring-line md:p-6" aria-label="Example chat">
      {/* Fixed height so the page doesn't move while the answer types out. */}
      <div className="flex h-[19rem] flex-col justify-end gap-4 overflow-hidden" aria-hidden={stage !== "done"}>
        <p className={`ml-auto max-w-[85%] rounded-3xl bg-paper px-5 py-3 shadow-sm transition-opacity duration-500 ${stage === "idle" ? "opacity-0" : "opacity-100"}`}>
          {c.question}
        </p>
        <div className={`flex gap-3 transition-opacity duration-300 ${stage === "idle" || stage === "asked" ? "opacity-0" : "opacity-100"}`}>
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-paper shadow-sm">
            <LogoMark size={18} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="leading-relaxed">
              {shown}
              {stage === "typing" && <span className="animate-blink ml-0.5 inline-block h-4 w-2 rounded-sm bg-midnight align-middle" />}
              {stage === "done" && (
                <span className="mx-0.5 inline-grid size-5 place-items-center rounded-full bg-paper align-text-top font-mono text-[11px] shadow-sm">1</span>
              )}
            </p>
            <span className={`mt-3 inline-flex min-h-9 items-center gap-2 rounded-full border border-line bg-paper py-1 pl-1 pr-3 text-sm transition-opacity ${stage === "done" ? "opacity-100" : "opacity-0"}`}>
              <span className="grid size-6 place-items-center rounded-full bg-mist font-mono text-xs">1</span>
              {c.source}
            </span>
          </div>
        </div>
        {stage === "asked" && (
          <span className="flex gap-1 pl-11" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <span key={i} className="size-1.5 animate-bounce rounded-full bg-slate" style={{ animationDelay: `${i * 120}ms` }} />
            ))}
          </span>
        )}
      </div>
      <Link
        href={c.cta.href}
        className="nudge-parent mt-4 flex min-h-14 items-center justify-between gap-2 rounded-full bg-paper pl-5 pr-2 text-slate ring-1 ring-line transition hover:ring-midnight"
      >
        {c.cta.label}
        <span aria-hidden="true" className="nudge grid size-10 place-items-center rounded-full bg-midnight text-paper"><ArrowIcon up /></span>
      </Link>
    </div>
  );
}
