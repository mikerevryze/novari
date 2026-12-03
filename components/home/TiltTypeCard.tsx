"use client";

import { m, useInView, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { useRef } from "react";
import { TypeCard } from "@/components/quiz/TypeCard";
import { buildType } from "@/lib/quiz/type";

const EXAMPLE = buildType("wired", "sleep", { drive: 74, recharge: 24, calm: 22 });

/** The example type card. It tilts toward the pointer, and its bars fill when it scrolls into view. */
export function TiltTypeCard() {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once: true, margin: "0px 0px -15% 0px" });
  const reduce = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotateX = useSpring(useTransform(y, [-0.5, 0.5], [10, -10]), { stiffness: 200, damping: 20 });
  const rotateY = useSpring(useTransform(x, [-0.5, 0.5], [-12, 12]), { stiffness: 200, damping: 20 });

  return (
    <div ref={ref} style={{ perspective: 1000 }} className="mx-auto w-full max-w-sm">
      <m.div
        style={reduce ? undefined : { rotateX, rotateY, transformStyle: "preserve-3d" }}
        initial={{ rotate: -3 }}
        whileHover={reduce ? undefined : { scale: 1.03, rotate: 0 }}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          x.set((e.clientX - r.left) / r.width - 0.5);
          y.set((e.clientY - r.top) / r.height - 0.5);
        }}
        onPointerLeave={() => {
          x.set(0);
          y.set(0);
        }}
      >
        {/* Remount when seen so the bars fill in view. */}
        <TypeCard key={seen ? "seen" : "idle"} type={EXAMPLE} className="shadow-2xl ring-1 ring-paper/10" />
      </m.div>
      <p className="mt-4 text-center font-mono text-xs uppercase tracking-widest text-paper/60">Example</p>
    </div>
  );
}
