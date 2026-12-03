import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ButtonLink } from "@/components/Button";
import { ProgressRing } from "@/components/ProgressRing";
import { CheckInForm } from "@/components/tracker/CheckInForm";
import { DoseRow } from "@/components/tracker/DoseRow";
import { SCORES } from "@/lib/tracker/checkin";
import { getCheckIns, getDoseLogs, getProtocol } from "@/lib/tracker/repo";
import { CYCLE_DAYS, cycleDay, slotsForDay } from "@/lib/tracker/schedule";
import { requireMember } from "@/lib/tracker/session";
import { addDays, formatTime, localDate, zonedToUtc } from "@/lib/tracker/time";

export const metadata: Metadata = { title: "Today" };

export default function TodayPage() {
  return (
    <Suspense fallback={<div className="h-96" aria-busy="true" />}>
      <Today />
    </Suspense>
  );
}

const clock = (d: Date, tz: string) => new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", minute: "2-digit" }).format(d);

async function Today() {
  const me = await requireMember("/app");
  if (!me.onboardedAt) redirect("/app/welcome");
  const tz = me.timezone;
  const today = localDate(tz);
  const items = await getProtocol(me.id);
  const slots = slotsForDay(items, today, tz);
  const [logs, checkIns] = await Promise.all([
    getDoseLogs(me.id, zonedToUtc(today, "00:00", tz), zonedToUtc(addDays(today, 1), "00:00", tz)),
    getCheckIns(me.id, today),
  ]);
  const cycle = cycleDay(items, today);
  const todays = checkIns.find((c) => c.kind === "daily");
  const loggedCount = slots.filter((s) => logs.some((l) => l.protocolItemId === s.item.id && l.scheduledFor.getTime() === s.scheduledFor.getTime())).length;
  const dateLabel = new Intl.DateTimeFormat("en-US", { timeZone: tz, weekday: "long", month: "long", day: "numeric" }).format(new Date());

  return (
    <div className="space-y-8">
      <header className="flex flex-col items-center gap-3 text-center">
        <p className="label text-slate">{dateLabel}</p>
        {cycle ? (
          <>
            <ProgressRing day={cycle.day} total={CYCLE_DAYS} label={`Cycle ${cycle.cycle} · Day`} />
            <p className="text-slate">
              <span className="font-mono">{loggedCount}</span> of <span className="font-mono">{slots.length}</span> logged today
            </p>
          </>
        ) : (
          <h1 className="text-3xl">Today</h1>
        )}
      </header>

      {cycle && cycle.day >= 28 && (
        <section className="rounded-card border-l-4 border-tide bg-paper p-5">
          <h2 className="text-lg">Your 30-day check-in</h2>
          <p className="mt-1 text-slate">A 2-minute look back, with a summary you can share with your provider.</p>
          <Link href="/app/check-in" className="mt-3 inline-flex min-h-tap items-center font-semibold underline underline-offset-4">Start the 30-day check-in</Link>
        </section>
      )}

      <section aria-labelledby="doses-heading" className="rounded-card bg-paper p-5">
        <h2 id="doses-heading" className="text-xl">Today&apos;s doses</h2>
        {items.length === 0 ? (
          <div className="mt-3">
            <p className="text-slate">Add what you take and when. You&apos;ll log each dose here with one tap.</p>
            <ButtonLink href="/app/protocol" variant="secondary" className="mt-4">Add to your protocol</ButtonLink>
          </div>
        ) : slots.length === 0 ? (
          <p className="mt-3 text-slate">Nothing scheduled today.</p>
        ) : (
          <ul className="mt-1 divide-y divide-line">
            {slots.map((s) => {
              const log = logs.find((l) => l.protocolItemId === s.item.id && l.scheduledFor.getTime() === s.scheduledFor.getTime());
              return (
                <DoseRow
                  key={`${s.item.id}-${s.time}`}
                  itemId={s.item.id}
                  name={s.item.name}
                  doseLabel={s.item.doseLabel}
                  timeLabel={formatTime(s.time)}
                  scheduledFor={s.scheduledFor.toISOString()}
                  log={log ? { status: log.status, at: log.takenAt ? clock(log.takenAt, tz) : null } : null}
                />
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="checkin-heading" className="rounded-card bg-paper p-5">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="checkin-heading" className="text-xl">15-second check-in</h2>
          {todays && <span className="label text-tide">Checked in</span>}
        </div>
        {todays && (
          <p className="mt-2 font-mono text-sm text-slate">
            {SCORES.map((s) => `${s.label} ${todays[s.key]}`).join(" · ")}
          </p>
        )}
        <div className="mt-4">
          <CheckInForm initial={todays ?? {}} submitLabel={todays ? "Update check-in" : "Save check-in"} />
        </div>
      </section>

      {!me.smsEnabled && (
        <section className="rounded-card border border-line p-5">
          <h2 className="text-lg">Log by text</h2>
          <p className="mt-1 text-slate">Get a text at each dose time and reply 1 to log it. Check in by replying with 5 numbers.</p>
          <Link href="/app/settings#texts" className="mt-3 inline-flex min-h-tap items-center font-semibold underline underline-offset-4">Turn on text reminders</Link>
        </section>
      )}
    </div>
  );
}
