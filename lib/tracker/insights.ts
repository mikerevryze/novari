import { SCORES, type ScoreKey } from "./checkin";
import { addDays } from "./time";

export type CheckInPoint = { date: string } & Record<ScoreKey, number>;
export type Comparison = { key: ScoreKey; label: string; before: number | null; recent: number | null; nBefore: number; nRecent: number };

export const WINDOW_DAYS = 14;

const avg = (xs: number[]) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 : null);

/**
 * Average of each score in the 14 days before a start date vs the most recent 14 days.
 * The member's own numbers only. Not evidence that anything had an effect.
 */
export function compareAround(points: CheckInPoint[], startDate: string, today: string): Comparison[] {
  const beforeFrom = addDays(startDate, -WINDOW_DAYS);
  const recentFrom = addDays(today, -(WINDOW_DAYS - 1));
  const before = points.filter((p) => p.date >= beforeFrom && p.date < startDate);
  const recent = points.filter((p) => p.date >= recentFrom && p.date <= today && p.date >= startDate);
  return SCORES.map((s) => ({
    key: s.key,
    label: s.label,
    before: avg(before.map((p) => p[s.key])),
    recent: avg(recent.map((p) => p[s.key])),
    nBefore: before.length,
    nRecent: recent.length,
  }));
}

export function adherence(logs: { status: string }[], scheduled: number) {
  if (!scheduled) return null;
  const done = logs.filter((l) => l.status === "taken" || l.status === "late").length;
  return Math.round((Math.min(done, scheduled) / scheduled) * 100);
}
