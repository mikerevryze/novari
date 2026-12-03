import { formatTime } from "./time";

const DAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function scheduleLabel(i: { daysOfWeek: number[]; times: string[]; startDate: string; endDate: string | null }) {
  const days = i.daysOfWeek.length === 7 ? "Every day" : i.daysOfWeek.map((d) => DAY[d]).join(", ");
  const range = i.endDate ? `${i.startDate} to ${i.endDate}` : `from ${i.startDate}`;
  return `${days} · ${i.times.map(formatTime).join(", ")} · ${range}`;
}

/** Schedule without the date range, for tight spaces. */
export function formatScheduleSummary(i: { daysOfWeek: number[]; times: string[] }) {
  const days = i.daysOfWeek.length === 7 ? "Every day" : i.daysOfWeek.map((d) => DAY[d]).join(", ");
  return `${days} · ${i.times.map(formatTime).join(", ")}`;
}
