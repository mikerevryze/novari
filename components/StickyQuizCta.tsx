"use client";

import Link from "next/link";
import { ArrowIcon } from "@/components/Button";
import { useEffect, useState } from "react";
import { hero } from "@/lib/copy/home";

/** Mobile only: "Take the 2-minute quiz" pinned to the bottom once the page header has scrolled away. */
export function StickyQuizCta({ after = 480 }: { after?: number }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > after);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [after]);
  if (!show) return null;
  return (
    <div className="animate-rise fixed inset-x-0 bottom-0 z-30 bg-gradient-to-t from-midnight/25 to-transparent p-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:hidden print:hidden">
      <Link
        href={hero.primaryCta.href}
        className="nudge-parent flex min-h-14 items-center justify-center gap-2 rounded-full bg-dawn text-lg font-semibold text-midnight shadow-[0_12px_30px_-10px_rgb(20_23_58/0.6)]"
      >
        {hero.primaryCta.label} <span aria-hidden="true" className="nudge"><ArrowIcon /></span>
      </Link>
    </div>
  );
}
