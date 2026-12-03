import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PrintButton } from "@/components/tracker/PrintButton";
import { DAY30_QUESTIONS, SCORES } from "@/lib/tracker/checkin";
import { formatScheduleSummary } from "@/lib/tracker/format";
import { adherence, compareAround } from "@/lib/tracker/insights";
import { METRICS, METRIC_TYPES } from "@/lib/tracker/metrics";
import { getCheckIns, getDoseLogs, getMetrics, getProtocol } from "@/lib/tracker/repo";
import { CYCLE_DAYS, slotsForDay } from "@/lib/tracker/schedule";
import { requireMember } from "@/lib/tracker/session";
import { addDays, localDate, zonedToUtc } from "@/lib/tracker/time";

export const metadata: Metadata = { title: "30-day summary" };

export default function SummaryPage() {
  return (
    <Suspense fallback={<div className="h-96" aria-busy="true" />}>
      <Summary />
    </Suspense>
  );
}

const avg = (xs: number[]) => (xs.length ? (Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10).toString() : "–");

async function Summary() {
  const me = await requireMember("/app/summary");
  const tz = me.timezone;
  const today = localDate(tz);
  const from = addDays(today, -(CYCLE_DAYS - 1));
  const fromUtc = zonedToUtc(from, "00:00", tz);
  const nowUtc = new Date();
  const [items, logs, checkIns, metrics] = await Promise.all([
    getProtocol(me.id),
    getDoseLogs(me.id, fromUtc, nowUtc),
    getCheckIns(me.id, addDays(from, -14)),
    getMetrics(me.id, fromUtc),
  ]);
  const daily = checkIns.filter((c) => c.kind === "daily");
  const period = daily.filter((c) => c.date >= from);
  const day30 = checkIns.filter((c) => c.kind === "day30").at(-1);
  const extra = (day30?.extra as Record<string, string> | null) ?? {};
  const inPeriod = items.filter((i) => i.startDate <= today && (!i.endDate || i.endDate >= from));

  // Scheduled slots so far in the period, per item.
  const perItem = inPeriod.map((i) => {
    let scheduled = 0;
    for (let d = from; d <= today; d = addDays(d, 1)) {
      scheduled += slotsForDay([i], d, tz).filter((s) => s.scheduledFor <= nowUtc).length;
    }
    const itemLogs = logs.filter((l) => l.protocolItemId === i.id);
    return { item: i, scheduled, pct: adherence(itemLogs, scheduled), skipped: itemLogs.filter((l) => l.status === "skipped").length };
  });
  const generated = new Intl.DateTimeFormat("en-US", { timeZone: tz, dateStyle: "long" }).format(nowUtc);

  return (
    <article className="space-y-8 print:space-y-6 print:text-sm">
      <header className="space-y-2">
        <p className="label text-slate">novari · member summary</p>
        <h1 className="text-3xl">30-day summary</h1>
        <p className="text-slate">
          {me.name ? `${me.name} · ` : ""}{me.email} · {from} to {today} · generated {generated}
        </p>
        <div className="flex flex-wrap gap-3 pt-2 print:hidden">
          <PrintButton />
          <Link href="/app/check-in" className="inline-flex min-h-tap items-center underline underline-offset-4">Edit 30-day answers</Link>
        </div>
        <p className="text-sm text-slate print:hidden">Tip: in the print window, choose “Save as PDF” as the destination.</p>
      </header>

      <section aria-labelledby="s-protocol">
        <h2 id="s-protocol" className="text-xl">Protocol</h2>
        {perItem.length === 0 ? (
          <p className="mt-2 text-slate">Nothing on the protocol in this period.</p>
        ) : (
          <table className="mt-3 w-full text-left">
            <thead>
              <tr className="label text-slate">
                <th scope="col" className="py-1 pr-2 font-medium">Item</th>
                <th scope="col" className="py-1 pr-2 font-medium">Dose (as written on prescription)</th>
                <th scope="col" className="py-1 text-right font-medium">Logged</th>
              </tr>
            </thead>
            <tbody>
              {perItem.map(({ item, scheduled, pct, skipped }) => (
                <tr key={item.id} className="border-t border-line align-top">
                  <th scope="row" className="py-2 pr-2 font-medium">
                    {item.name}
                    <span className="block text-sm font-normal text-slate">{formatScheduleSummary(item)}</span>
                  </th>
                  <td className="py-2 pr-2">{item.doseLabel || "Not entered"}</td>
                  <td className="py-2 text-right font-mono">
                    {pct === null ? "–" : `${pct}%`}
                    <span className="block text-xs text-slate">{scheduled} scheduled{skipped ? `, ${skipped} skipped` : ""}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="mt-2 text-sm text-slate">Doses are entered by the member, copied from their prescription label.</p>
      </section>

      <section aria-labelledby="s-scores">
        <h2 id="s-scores" className="text-xl">Daily check-ins</h2>
        <p className="mt-1 text-sm text-slate">{period.length} of {CYCLE_DAYS} days checked in. Scores are 1 (low) to 5 (high); for soreness, 5 means very sore.</p>
        <table className="mt-3 w-full text-left">
          <thead>
            <tr className="label text-slate">
              <th scope="col" className="py-1 font-medium">Score</th>
              <th scope="col" className="py-1 text-right font-medium">30-day avg</th>
              <th scope="col" className="py-1 text-right font-medium">First 7 days</th>
              <th scope="col" className="py-1 text-right font-medium">Last 7 days</th>
            </tr>
          </thead>
          <tbody className="font-mono">
            {SCORES.map((s) => (
              <tr key={s.key} className="border-t border-line">
                <th scope="row" className="py-2 font-sans font-medium">{s.label}</th>
                <td className="py-2 text-right">{avg(period.map((c) => c[s.key]))}</td>
                <td className="py-2 text-right">{avg(period.filter((c) => c.date < addDays(from, 7)).map((c) => c[s.key]))}</td>
                <td className="py-2 text-right">{avg(period.filter((c) => c.date > addDays(today, -7)).map((c) => c[s.key]))}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {inPeriod
          .filter((i) => i.startDate >= addDays(from, -14))
          .map((i) => {
            const rows = compareAround(daily, i.startDate, today).filter((r) => r.before !== null && r.recent !== null);
            return rows.length ? (
              <p key={i.id} className="mt-3 text-sm">
                Since starting {i.name} on {i.startDate}: {rows.map((r) => `${r.label} ${r.before} → ${r.recent}`).join(", ")} (14-day averages).
              </p>
            ) : null;
          })}
      </section>

      <section aria-labelledby="s-metrics">
        <h2 id="s-metrics" className="text-xl">Measurements</h2>
        {metrics.length === 0 ? (
          <p className="mt-2 text-slate">None logged in this period.</p>
        ) : (
          <table className="mt-3 w-full text-left">
            <thead>
              <tr className="label text-slate">
                <th scope="col" className="py-1 font-medium">Measure</th>
                <th scope="col" className="py-1 text-right font-medium">First</th>
                <th scope="col" className="py-1 text-right font-medium">Latest</th>
                <th scope="col" className="py-1 text-right font-medium">Entries</th>
              </tr>
            </thead>
            <tbody className="font-mono">
              {METRIC_TYPES.map((t) => {
                const ms = metrics.filter((m) => m.type === t);
                if (!ms.length) return null;
                const u = METRICS[t].unit;
                return (
                  <tr key={t} className="border-t border-line">
                    <th scope="row" className="py-2 font-sans font-medium">{METRICS[t].label}</th>
                    <td className="py-2 text-right">{ms[0].value} {u}</td>
                    <td className="py-2 text-right">{ms.at(-1)!.value} {u}</td>
                    <td className="py-2 text-right">{ms.length}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>

      <section aria-labelledby="s-notes">
        <h2 id="s-notes" className="text-xl">In the member&apos;s words</h2>
        {day30 ? (
          <dl className="mt-3 space-y-3">
            {DAY30_QUESTIONS.map((q) => (
              <div key={q.key}>
                <dt className="font-medium">{q.label}</dt>
                <dd className="mt-1 whitespace-pre-wrap text-slate">{extra[q.key]?.trim() || "No answer"}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="mt-2 text-slate">
            No 30-day check-in yet. <Link href="/app/check-in" className="underline underline-offset-4 print:no-underline">Fill it in</Link> to add your answers here.
          </p>
        )}
      </section>

      <footer className="border-t border-line pt-4 text-sm text-slate">
        Self-reported by the member in the novari app. These are the member&apos;s own logs, not clinical measurements, and they don&apos;t show that any product caused a change. Not medical advice.
      </footer>
    </article>
  );
}
