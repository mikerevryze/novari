import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { TrendChart, type Marker } from "@/components/tracker/TrendChart";
import { SCORES } from "@/lib/tracker/checkin";
import { compareAround, WINDOW_DAYS } from "@/lib/tracker/insights";
import { METRICS, METRIC_TYPES } from "@/lib/tracker/metrics";
import { getCheckIns, getMetrics, getProtocol } from "@/lib/tracker/repo";
import { requireMember } from "@/lib/tracker/session";
import { addDays, localDate, zonedToUtc } from "@/lib/tracker/time";

export const metadata: Metadata = { title: "Insights" };

export default function InsightsPage({ searchParams }: PageProps<"/app/insights">) {
  return (
    <>
      <h1 className="text-3xl">Insights.</h1>
      <p className="mt-2 text-slate">How you&apos;ve felt over time. Green lines mark when you started something, dashed lines when you stopped.</p>
      <Suspense fallback={<div className="h-96" aria-busy="true" />}>
        <Insights searchParams={searchParams} />
      </Suspense>
    </>
  );
}

const day = (d: string) => Date.parse(`${d}T00:00:00Z`);

async function Insights({ searchParams }: { searchParams: PageProps<"/app/insights">["searchParams"] }) {
  const me = await requireMember("/app/insights");
  const q = await searchParams;
  const range = [30, 60, 90].includes(Number(q.range)) ? Number(q.range) : 30;
  const tz = me.timezone;
  const today = localDate(tz);
  const from = addDays(today, -(range - 1));
  // Load extra history so the "14 days before" comparison works for recent starts.
  const [items, checkIns, metrics] = await Promise.all([
    getProtocol(me.id),
    getCheckIns(me.id, addDays(from, -WINDOW_DAYS)),
    getMetrics(me.id, zonedToUtc(from, "00:00", tz)),
  ]);

  const markers: Marker[] = items.flatMap((i) => [
    ...(i.startDate >= from && i.startDate <= today ? [{ at: day(i.startDate), label: `Started ${i.name}`, kind: "start" as const }] : []),
    ...(i.endDate && i.endDate >= from && i.endDate <= today ? [{ at: day(i.endDate), label: `Ended ${i.name}`, kind: "end" as const }] : []),
  ]);
  const daily = checkIns.filter((c) => c.kind === "daily");
  const inRange = daily.filter((c) => c.date >= from);
  const comparisons = items
    .filter((i) => i.startDate <= today && i.startDate > addDays(today, -365))
    .map((i) => ({ item: i, rows: compareAround(daily, i.startDate, today) }))
    .filter((c) => c.rows.some((r) => r.nBefore > 0 && r.nRecent > 0));

  return (
    <div className="mt-6 space-y-8">
      <nav aria-label="Range" className="flex gap-2">
        {[30, 60, 90].map((d) => (
          <Link key={d} href={`/app/insights?range=${d}`} aria-current={d === range ? "page" : undefined} className={`inline-flex min-h-tap items-center rounded-button border px-4 font-mono text-sm ${d === range ? "border-midnight bg-midnight text-paper" : "border-line bg-paper"}`}>
            {d} days
          </Link>
        ))}
      </nav>

      {markers.length > 0 && (
        <ul aria-label="Protocol changes" className="flex flex-wrap gap-2 text-sm">
          {markers.map((m, i) => (
            <li key={i} className={`rounded-full border px-3 py-1 ${m.kind === "start" ? "border-tide text-tide" : "border-slate text-slate"}`}>
              <span className="font-mono">{new Date(m.at).toISOString().slice(5, 10)}</span> {m.label}
            </li>
          ))}
        </ul>
      )}

      {comparisons.map(({ item, rows }) => (
        <section key={item.id} aria-label={`Before and after ${item.name}`} className="rounded-card border-l-4 border-tide bg-paper p-5">
          <h2 className="text-lg">Since you started {item.name}</h2>
          <p className="mt-1 text-sm text-slate">
            Your average in the {WINDOW_DAYS} days before {item.startDate} vs your most recent {WINDOW_DAYS} days.
          </p>
          <table className="mt-3 w-full text-left">
            <thead>
              <tr className="label text-slate">
                <th scope="col" className="py-1 font-medium">Score</th>
                <th scope="col" className="py-1 text-right font-medium">Before</th>
                <th scope="col" className="py-1 text-right font-medium">Recent</th>
              </tr>
            </thead>
            <tbody className="font-mono">
              {rows.map((r) => (
                <tr key={r.key} className="border-t border-line">
                  <th scope="row" className="py-2 font-sans font-medium">{r.label}</th>
                  <td className="py-2 text-right">{r.before ?? "–"}</td>
                  <td className="py-2 text-right">{r.recent ?? "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-sm font-medium">This is your own logged data, not evidence that anything caused a change. Many things affect how you feel. Talk it over with your provider.</p>
        </section>
      ))}

      <section aria-labelledby="scores-heading">
        <h2 id="scores-heading" className="text-xl">Check-in scores</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {SCORES.map((s) => (
            <TrendChart
              key={s.key}
              title={s.label}
              points={inRange.map((c) => ({ at: day(c.date), value: c[s.key] }))}
              from={day(from)}
              to={day(today)}
              markers={markers}
              domain={[1, 5]}
            />
          ))}
        </div>
      </section>

      <section aria-labelledby="metrics-heading">
        <h2 id="metrics-heading" className="text-xl">Measurements</h2>
        {metrics.length === 0 ? (
          <p className="mt-2 text-slate">
            No measurements yet. <Link href="/app/log" className="underline underline-offset-4">Add one on your log</Link>.
          </p>
        ) : (
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {METRIC_TYPES.filter((t) => metrics.some((m) => m.type === t)).map((t) => (
              <TrendChart
                key={t}
                title={METRICS[t].label}
                unit={METRICS[t].unit}
                points={metrics.filter((m) => m.type === t).map((m) => ({ at: day(localDate(tz, m.recordedAt)), value: m.value }))}
                from={day(from)}
                to={day(today)}
                markers={markers}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
