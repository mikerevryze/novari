"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Header colors per section theme. Sections opt in with data-header="dark" (etc.); the header
 * takes the color of whatever section sits under it.
 */
const THEMES = {
  default: "bg-cream/90 text-midnight border-line",
  cream: "bg-cream/90 text-midnight border-transparent",
  sand: "bg-sand/95 text-midnight border-transparent",
  clay: "bg-clay/95 text-midnight border-transparent",
  teal: "bg-teal/95 text-paper border-transparent surface-dark",
  dark: "bg-midnight/95 text-paper border-transparent surface-dark",
} as const;
export type HeaderTheme = keyof typeof THEMES;

export function HeaderShell({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const [theme, setTheme] = useState<HeaderTheme>("default");

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const h = ref.current?.offsetHeight ?? 64;
      // The section just under the header's bottom edge.
      const under = document.elementsFromPoint(window.innerWidth / 2, h + 1).find((el) => !ref.current?.contains(el));
      const t = under?.closest<HTMLElement>("[data-header]")?.dataset.header as HeaderTheme | undefined;
      setTheme(t && t in THEMES ? t : "default");
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <header
      ref={ref}
      data-theme={theme}
      className={`print:hidden sticky top-0 z-40 border-b backdrop-blur-md transition-colors duration-300 ${THEMES[theme]}`}
    >
      {children}
    </header>
  );
}
