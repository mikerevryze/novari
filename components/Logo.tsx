type LogoVariant = "light" | "dark" | "mono" | "inherit";

type LogoProps = {
  /** light = Midnight on light backgrounds, dark = Paper on Midnight, mono = one color (currentColor) everywhere */
  variant?: LogoVariant;
  /** Show the "novari" wordmark next to the mark. */
  wordmark?: boolean;
  size?: number;
  className?: string;
};

const strokeClass: Record<LogoVariant, string> = {
  light: "text-midnight",
  dark: "text-paper",
  mono: "",
  /** Takes the text color of its parent; the dot stays Dawn. */
  inherit: "",
};

export function LogoMark({ variant = "light", size = 32, className = "" }: Omit<LogoProps, "wordmark">) {
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
      className={`${strokeClass[variant]} ${className}`}
    >
      <path
        d="M16 50 V16 L48 50 V31"
        fill="none"
        stroke="currentColor"
        strokeWidth="8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="48" cy="15" r="7" fill={variant === "mono" ? "currentColor" : "#FFB23E"} />
    </svg>
  );
}

export function Logo({ variant = "light", wordmark = true, size = 32, className = "" }: LogoProps) {
  return (
    <span className={`inline-flex items-center gap-2 ${strokeClass[variant]} ${className}`}>
      <LogoMark variant={variant} size={size} />
      {wordmark ? (
        <span className="wordmark leading-none" style={{ fontSize: size * 0.75 }}>
          novari
        </span>
      ) : (
        <span className="sr-only">novari</span>
      )}
    </span>
  );
}
