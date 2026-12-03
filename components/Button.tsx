import Link from "next/link";
import type { ComponentProps } from "react";

/**
 * Pill buttons. primary = Dawn (amber) fill: one per screen. secondary = Midnight fill.
 * ghost = outlined. ghost-dark = outlined on dark. glass = frosted, for dark or photo panels.
 */
type Variant = "primary" | "secondary" | "ghost" | "ghost-dark" | "glass";

const base =
  "nudge-parent inline-flex min-h-tap items-center justify-center gap-2 rounded-full px-6 font-semibold transition-[background-color,filter,box-shadow] disabled:cursor-not-allowed disabled:opacity-50";

const variants: Record<Variant, string> = {
  primary: "bg-dawn text-midnight shadow-[0_8px_24px_-10px_rgb(255_178_62/0.8)] hover:brightness-95",
  secondary: "bg-midnight text-paper hover:bg-midnight/90",
  ghost: "border border-midnight text-midnight hover:bg-midnight/5",
  "ghost-dark": "border border-paper/60 text-paper hover:bg-paper/10",
  glass: "border border-paper/35 bg-paper/15 text-paper backdrop-blur-md hover:bg-paper/25",
};

export function buttonClass(variant: Variant = "secondary", extra = "") {
  return `${base} ${variants[variant]} ${extra}`;
}

/** A right arrow drawn as SVG so it sits centered in any circle. */
export function ArrowIcon({ size = 18, up = false }: { size?: number; up?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={up ? "-rotate-90" : ""}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

/** The arrow that nudges right when its button is hovered. */
export function Arrow() {
  return (
    <span aria-hidden="true" className="nudge">
      <ArrowIcon />
    </span>
  );
}

export function Button({ variant = "secondary", className = "", ...props }: ComponentProps<"button"> & { variant?: Variant }) {
  return <button className={buttonClass(variant, className)} {...props} />;
}

export function ButtonLink({
  variant = "secondary",
  className = "",
  arrow = false,
  children,
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant; arrow?: boolean }) {
  return (
    <Link className={buttonClass(variant, className)} {...props}>
      {children}
      {arrow && <Arrow />}
    </Link>
  );
}
