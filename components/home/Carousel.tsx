"use client";

import { useRef, type ReactNode } from "react";
import { ArrowIcon } from "@/components/Button";

/**
 * Horizontal snap carousel. Swipes on touch, drags with a mouse, and has previous/next
 * buttons on larger screens. A drag never counts as a click on the card under it.
 */
export function Carousel({ label, children, tone = "light" }: { label: string; children: ReactNode; tone?: "light" | "dark" }) {
  const ref = useRef<HTMLUListElement>(null);
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);

  const by = (dir: 1 | -1) => {
    const el = ref.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" });
  };
  const btn = `hidden size-12 place-items-center rounded-full border transition-colors md:grid ${
    tone === "dark" ? "border-paper/40 text-paper hover:bg-paper/15" : "border-midnight/30 text-midnight hover:bg-midnight/10"
  }`;

  return (
    <div role="region" aria-roledescription="carousel" aria-label={label}>
      <div className="flex items-center justify-between gap-4">
        <p className="label opacity-80">{label}</p>
        <div className="flex gap-2">
          <button type="button" className={btn} onClick={() => by(-1)} aria-label="Previous"><span className="rotate-180"><ArrowIcon /></span></button>
          <button type="button" className={btn} onClick={() => by(1)} aria-label="Next"><ArrowIcon /></button>
        </div>
      </div>
      <ul
        ref={ref}
        className="no-scrollbar -mx-6 mt-4 flex cursor-grab snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-6 px-6 pb-2 active:cursor-grabbing md:-mx-12 md:scroll-px-12 md:px-12"
        onPointerDown={(e) => {
          if (e.pointerType !== "mouse" || !ref.current) return;
          drag.current = { x: e.clientX, left: ref.current.scrollLeft, moved: false };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          const el = ref.current;
          if (!d || !el) return;
          const dx = e.clientX - d.x;
          if (Math.abs(dx) > 4) {
            d.moved = true;
            el.style.scrollSnapType = "none";
            el.scrollLeft = d.left - dx;
          }
        }}
        onPointerUp={() => {
          if (ref.current) ref.current.style.scrollSnapType = "";
          setTimeout(() => (drag.current = null), 0);
        }}
        onPointerLeave={() => {
          if (ref.current) ref.current.style.scrollSnapType = "";
          drag.current = null;
        }}
        onClickCapture={(e) => {
          if (drag.current?.moved) {
            e.preventDefault();
            e.stopPropagation();
          }
        }}
        onDragStart={(e) => e.preventDefault()}
      >
        {children}
      </ul>
    </div>
  );
}
