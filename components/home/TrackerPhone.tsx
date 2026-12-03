"use client";

import { m, useInView } from "motion/react";
import { useRef } from "react";
import { Art } from "@/components/Art";
import { trackerPreview } from "@/lib/copy/home";

/** The tracker in a phone frame. The day ring and the 5 scores fill in when it scrolls into view. */
export function TrackerPhone() {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once: true, margin: "0px 0px -15% 0px" });
  const { sample, note } = trackerPreview;
  const size = 150;
  const stroke = 10;
  const r = (size - stroke * 2) / 2;
  const c = size / 2;
  const fraction = sample.day / 30;
  const angle = fraction * 2 * Math.PI - Math.PI / 2;
  const ease = [0.2, 0.8, 0.2, 1] as const;

  return (
    <div ref={ref} className="relative overflow-hidden rounded-panel">
      <div className="absolute inset-0">
        <Art slot="tracker-bg" fill sizes="(min-width: 1024px) 640px, 100vw" />
      </div>
      <div className="relative grid place-items-center px-6 py-12 md:py-16">
        <div className="w-[17.5rem] rounded-[2.75rem] bg-midnight p-2.5 shadow-[0_40px_80px_-30px_rgb(20_23_58/0.8)]">
          <div
            className="relative overflow-hidden rounded-[2.25rem] bg-cream px-5 pb-6 pt-9"
            role="group"
            aria-label="Tracker preview with example data"
          >
            <span aria-hidden="true" className="absolute left-1/2 top-2.5 h-5 w-20 -translate-x-1/2 rounded-full bg-midnight" />
            <div className="flex items-center justify-between">
              <span className="label text-slate">Today</span>
              <span className="label text-slate">{note}</span>
            </div>
            <figure className="relative mx-auto mt-4 grid place-items-center" style={{ width: size, height: size }}>
              <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`Day ${sample.day} of 30`}>
                <circle cx={c} cy={c} r={r} fill="none" stroke="var(--line)" strokeWidth={stroke} />
                <m.circle
                  cx={c}
                  cy={c}
                  r={r}
                  fill="none"
                  stroke="var(--midnight)"
                  strokeWidth={stroke}
                  strokeLinecap="round"
                  transform={`rotate(-90 ${c} ${c})`}
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: seen ? fraction : 0 }}
                  transition={{ duration: 1.2, ease }}
                />
                <m.circle
                  cx={c + r * Math.cos(angle)}
                  cy={c + r * Math.sin(angle)}
                  r={stroke * 0.9}
                  fill="var(--dawn)"
                  stroke="var(--paper)"
                  strokeWidth={3}
                  initial={{ opacity: 0, scale: 0 }}
                  animate={seen ? { opacity: 1, scale: 1 } : {}}
                  transition={{ delay: 1.1, duration: 0.3 }}
                />
              </svg>
              <figcaption className="absolute inset-0 grid place-content-center text-center" aria-hidden="true">
                <span className="label text-slate">Day</span>
                <span className="font-mono text-3xl font-medium">
                  {String(sample.day).padStart(2, "0")}
                  <span className="text-base text-slate"> / 30</span>
                </span>
              </figcaption>
            </figure>
            <ul className="mt-5 space-y-2">
              {sample.doses.map((d) => (
                <li key={d.name} className="flex min-h-11 items-center justify-between rounded-2xl bg-paper px-3 text-sm shadow-sm">
                  <span>
                    <span className="font-mono text-slate">{d.time}</span> <span className="font-medium">{d.name}</span>
                  </span>
                  {d.logged ? <span className="label rounded-full bg-tide px-2 py-1 text-paper">Logged</span> : <span className="label text-slate">Due</span>}
                </li>
              ))}
            </ul>
            <dl className="mt-5 space-y-2">
              {sample.scores.map((s, i) => (
                <div key={s.label} className="grid grid-cols-[5.5rem_1fr_2rem] items-center gap-2">
                  <dt className="label text-[0.625rem] text-slate">{s.label}</dt>
                  <dd className="contents">
                    <span className="h-2 overflow-hidden rounded-full bg-line" aria-hidden="true">
                      <m.span
                        className="block h-full rounded-full bg-midnight"
                        initial={{ width: 0 }}
                        animate={{ width: seen ? `${(s.value / 5) * 100}%` : 0 }}
                        transition={{ delay: 0.3 + i * 0.1, duration: 0.8, ease }}
                      />
                    </span>
                    <span className="text-right font-mono text-sm font-medium">
                      {s.value}
                      <span className="text-xs text-slate">/5</span>
                    </span>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}
