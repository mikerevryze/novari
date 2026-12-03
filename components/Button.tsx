import Link from "next/link";
import type { ComponentProps } from "react";

/**
 * primary = Dawn fill. Use at most once per screen.
 * secondary = Midnight fill. ghost = outlined.
 */
type Variant = "primary" | "secondary" | "ghost" | "ghost-dark";

const base =
  "inline-flex min-h-tap items-center justify-center gap-2 rounded-button px-5 font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50";

const variants: Record<Variant, string> = {
  primary: "bg-dawn text-midnight hover:brightness-95",
  secondary: "bg-midnight text-paper hover:bg-midnight/90",
  ghost: "border border-midnight text-midnight hover:bg-midnight/5",
  "ghost-dark": "border border-paper/60 text-paper hover:bg-paper/10",
};

export function buttonClass(variant: Variant = "secondary", extra = "") {
  return `${base} ${variants[variant]} ${extra}`;
}

export function Button({ variant = "secondary", className = "", ...props }: ComponentProps<"button"> & { variant?: Variant }) {
  return <button className={buttonClass(variant, className)} {...props} />;
}

export function ButtonLink({ variant = "secondary", className = "", ...props }: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link className={buttonClass(variant, className)} {...props} />;
}
