import { addDays, dayOfWeek, daysBetween, zonedToUtc } from "./time";

export type ScheduleItem = {
  id: string;
  daysOfWeek: number[];
  times: string[];
  startDate: string;
  endDate: string | null;
  status: "active" | "paused" | "ended";
};

export type Slot<T extends ScheduleItem = ScheduleItem> = { item: T; time: string; scheduledFor: Date };

export const CYCLE_DAYS = 30;
/** A dose logged more than this long after its scheduled time is marked late. */
export const LATE_AFTER_MS = 2 * 60 * 60 * 1000;

export function isScheduledOn(item: ScheduleItem, date: string) {
  return (
    item.status === "active" &&
    item.startDate <= date &&
    (!item.endDate || date <= item.endDate) &&
    item.daysOfWeek.includes(dayOfWeek(date))
  );
}

/** Every scheduled dose on a local date, in time order. */
export function slotsForDay<T extends ScheduleItem>(items: T[], date: string, tz: string): Slot<T>[] {
  return items
    .filter((i) => isScheduledOn(i, date))
    .flatMap((item) => item.times.map((time) => ({ item, time, scheduledFor: zonedToUtc(date, time, tz) })))
    .sort((a, b) => a.scheduledFor.getTime() - b.scheduledFor.getTime());
}

/**
 * Day N of the current 30-day cycle. The cycle starts on the earliest start date among
 * active items and repeats every 30 days. null when nothing is active yet.
 */
export function cycleDay(items: ScheduleItem[], today: string): { day: number; cycle: number; start: string } | null {
  const starts = items.filter((i) => i.status === "active" && (!i.endDate || i.endDate >= today)).map((i) => i.startDate);
  if (!starts.length) return null;
  const first = starts.sort()[0];
  const since = daysBetween(first, today);
  if (since < 0) return null;
  const cycle = Math.floor(since / CYCLE_DAYS);
  return { day: (since % CYCLE_DAYS) + 1, cycle: cycle + 1, start: addDays(first, cycle * CYCLE_DAYS) };
}

export function statusForLog(scheduledFor: Date, at: Date): "taken" | "late" {
  return at.getTime() - scheduledFor.getTime() > LATE_AFTER_MS ? "late" : "taken";
}
