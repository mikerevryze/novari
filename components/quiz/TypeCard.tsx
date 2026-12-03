import { LogoMark } from "@/components/Logo";
import type { NovariType } from "@/lib/quiz/type";

const STATS = [
  ["drive", "Drive"],
  ["recharge", "Recharge"],
  ["calm", "Calm"],
] as const;

/** The shareable "Novari type" card. No products, answers or health details on it. */
export function TypeCard({ type, showStats = true, className = "" }: { type: NovariType; showStats?: boolean; className?: string }) {
  return (
    <figure aria-label={`Novari type: ${type.title}`} className={`surface-dark relative overflow-hidden rounded-card bg-midnight p-6 text-paper ${className}`}>
      <div aria-hidden="true" className="absolute -right-16 -top-16 size-48 rounded-full bg-dawn/20 blur-2xl" />
      <div className="relative flex items-center justify-between">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-paper/70">Novari type</p>
        <LogoMark variant="dark" size={24} />
      </div>
      <p className="relative mt-6 font-heading text-4xl font-semibold leading-[1.05] tracking-tight">
        {type.title.replace(/^The /, "")}
        <span className="text-dawn">.</span>
      </p>
      <figcaption className="relative mt-4 space-y-1 text-paper/85">
        <p>{type.lines[0]}</p>
        <p>{type.lines[1]}</p>
      </figcaption>
      {showStats && (
        <dl className="relative mt-6 space-y-3">
          {STATS.map(([k, label]) => (
            <div key={k} className="grid grid-cols-[1fr_auto] gap-y-1 font-mono text-xs uppercase tracking-widest text-paper/70">
              <dt>{label}</dt>
              <dd className="contents">
                <span>{type.stats[k]}</span>
                <span className="col-span-2 block h-2 overflow-hidden rounded-full bg-paper/15" aria-hidden="true">
                  <span className="animate-fill block h-full rounded-full bg-dawn" style={{ width: `${type.stats[k]}%` }} />
                </span>
              </dd>
            </div>
          ))}
        </dl>
      )}
    </figure>
  );
}
