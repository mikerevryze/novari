type ProgressRingProps = {
  day: number;
  total?: number;
  size?: number;
  label?: string;
};

/** The tracker's progress element: a ring with one Dawn dot at the current position. */
export function ProgressRing({ day, total = 30, size = 160, label = "Day" }: ProgressRingProps) {
  const stroke = 10;
  const r = (size - stroke * 2) / 2;
  const c = size / 2;
  const circumference = 2 * Math.PI * r;
  const fraction = Math.min(Math.max(day / total, 0), 1);
  const angle = fraction * 2 * Math.PI - Math.PI / 2;
  const dotX = c + r * Math.cos(angle);
  const dotY = c + r * Math.sin(angle);

  return (
    <figure className="relative inline-grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${label} ${day} of ${total}`}>
        <circle cx={c} cy={c} r={r} fill="none" stroke="var(--line)" strokeWidth={stroke} />
        <circle
          cx={c}
          cy={c}
          r={r}
          fill="none"
          stroke="var(--midnight)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${circumference * fraction} ${circumference}`}
          transform={`rotate(-90 ${c} ${c})`}
        />
        <circle cx={dotX} cy={dotY} r={stroke * 0.9} fill="var(--dawn)" stroke="var(--paper)" strokeWidth={3} />
      </svg>
      <figcaption className="absolute inset-0 grid place-content-center text-center" aria-hidden="true">
        <span className="label text-slate">{label}</span>
        <span className="font-mono text-3xl font-medium">
          {String(day).padStart(2, "0")}
          <span className="text-base text-slate"> / {total}</span>
        </span>
      </figcaption>
    </figure>
  );
}
