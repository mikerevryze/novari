import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { MetricForm } from "@/components/tracker/MetricForm";
import { SCORES } from "@/lib/tracker/checkin";
import { METRICS } from "@/lib/tracker/metrics";
import { getCheckIns, getDoseLogs, getMetrics, getProtocol } from "@/lib/tracker/repo";
import { requireMember } from "@/lib/tracker/session";
import { addDays, localDate, zonedToUtc } from "@/lib/tracker/time";

export const metadata: Metadata = { title: "Log" };

export default function LogPage({ searchParams }: PageProps<"/app/log">) {
  return (
    <>
      <h1 className="text-3xl">Your log.</h1>
      <p className="mt-2 text-slate">Every dose, check-in and measurement, newest first.</p>
      <Suspense fallback={<div className="h-64" aria-busy="true" />}>
        <Log searchParams={searchParams} />
      </Suspense>
    </>
  );
}

type Entry = { at: number; date: string; kind: "dose" | "check_in" | "metric"; title: string; detail: string; badge?: string; tone?: "tide" | "slate" };

async function Log({ searchParams }: { searchParams: PageProps<"/app/log">["searchParams"] }) {
  const me = await requireMember("/app/log");
  const q = await searchParams;
  const days = [30, 90, 365].includes(Number(q.days)) ? Number(q.days) : 30;
  const tz = me.timezone;
  const today = localDate(tz);
  const from = addDays(today, -(days - 1));
  const fromUtc = zonedToUtc(from, "00:00", tz);
  const [items, logs, checkIns, metrics] = await Promise.all([
    getProtocol(me.id),
    getDoseLogs(me.id, fromUtc, new Date()),
    getCheckIns(me.id, from),
    getMetrics(me.id, fromUtc),
  ]);
  const name = (id: string) => items.find((i) => i.id === id)?.name ?? "Removed item";
  const time = (d: Date) => new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", minute: "2-digit" }).format(d);

  const entries: Entry[] = [
    ...logs.map((l) => ({
      at: (l.takenAt ?? l.scheduledFor).getTime(),
      date: localDate(tz, l.scheduledFor),
      kind: "dose" as const,
      title: name(l.protocolItemId),
      detail: `Scheduled ${time(l.scheduledFor)}${l.takenAt ? ` · logged ${time(l.takenAt)}` : ""}${l.source === "sms" ? " · by text" : ""}${l.note ? ` · ${l.note}` : ""}`,
      badge: l.status === "taken" ? "Taken" : l.status === "late" ? "Late" : "Skipped",
      tone: l.status === "skipped" ? ("slate" as const) : ("tide" as const),
    })),
    ...checkIns.map((c) => ({
      at: c.createdAt.getTime(),
      date: c.date,
      kind: "check_in" as const,
      title: c.kind === "day30" ? "30-day check-in" : "Check-in",
      detail: `${SCORES.map((s) => `${s.label} ${c[s.key]}`).join(" · ")}${c.source === "sms" ? " · by text" : ""}${c.note ? ` · ${c.note}` : ""}`,
    })),
    ...metrics.map((m) => ({
      at: m.recordedAt.getTime(),
      date: localDate(tz, m.recordedAt),
      kind: "metric" as const,
      title: METRICS[m.type].label,
      detail: `${m.value} ${m.unit}${m.source !== "manual" ? ` · ${m.source.replace("_", " ")}` : ""}`,
    })),
  ].sort((a, b) => b.at - a.at);
  const dates = [...new Set(entries.map((e) => e.date))].sort((a, b) => b.localeCompare(a));

  return (
    <div className="mt-6 space-y-8">
      <section aria-labelledby="metric-heading" className="rounded-card bg-paper p-5">
        <h2 id="metric-heading" className="text-xl">Add a measurement</h2>
        <p className="mt-1 text-sm text-slate">Weight, sleep, resting heart rate and more. A phone app that syncs these is planned.</p>
        <div className="mt-4">
          <MetricForm today={today} />
        </div>
      </section>

      <nav aria-label="Range" className="flex gap-2">
        {[30, 90, 365].map((d) => (
          <Link key={d} href={`/app/log?days=${d}`} aria-current={d === days ? "page" : undefined} className={`inline-flex min-h-tap items-center rounded-button border px-4 font-mono text-sm ${d === days ? "border-midnight bg-midnight text-paper" : "border-line bg-paper"}`}>
            {d} days
          </Link>
        ))}
      </nav>

      {dates.length === 0 ? (
        <p className="text-slate">Nothing logged in the last {days} days.</p>
      ) : (
        dates.map((d) => (
          <section key={d} aria-label={d}>
            <h2 className="label text-slate">{new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric" }).format(new Date(`${d}T00:00:00Z`))}</h2>
            <ul className="mt-2 divide-y divide-line rounded-card bg-paper px-5">
              {entries
                .filter((e) => e.date === d)
                .map((e, i) => (
                  <li key={i} className="flex items-start justify-between gap-3 py-3">
                    <div>
                      <p className="font-medium">{e.title}</p>
                      <p className="text-sm text-slate">{e.detail}</p>
                    </div>
                    {e.badge && <span className={`label shrink-0 rounded-full px-3 py-1 ${e.tone === "tide" ? "bg-tide text-paper" : "bg-mist text-slate"}`}>{e.badge}</span>}
                  </li>
                ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
