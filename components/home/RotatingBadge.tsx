import { LogoMark } from "@/components/Logo";

/** A round badge with text running around the edge. It turns slowly unless reduced motion is on. */
export function RotatingBadge({ text, size = 112, className = "" }: { text: string; size?: number; className?: string }) {
  return (
    <span className={`relative grid place-items-center rounded-full bg-midnight text-paper shadow-xl ${className}`} style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="animate-spin-slow absolute inset-0" aria-hidden="true">
        <defs>
          <path id="badge-circle" d="M50 50 m-38 0 a38 38 0 1 1 76 0 a38 38 0 1 1 -76 0" />
        </defs>
        <text className="fill-current font-mono uppercase" style={{ fontSize: 8.4, letterSpacing: "0.12em" }}>
          <textPath href="#badge-circle">{text.repeat(2)}</textPath>
        </text>
      </svg>
      <LogoMark variant="dark" size={size * 0.32} />
      <span className="sr-only">{text}</span>
    </span>
  );
}
