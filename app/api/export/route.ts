import { asc, eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import { chatMessages, chatThreads, quizResults, users } from "@/lib/db/schema";
import { SCORES } from "@/lib/tracker/checkin";
import { toCsv, type CsvRow } from "@/lib/tracker/csv";
import { METRICS } from "@/lib/tracker/metrics";
import { getCheckIns, getDoseLogs, getMetrics, getProtocol } from "@/lib/tracker/repo";
import { userIdFromRequest } from "@/lib/tracker/session";
import { localDate, localTime } from "@/lib/tracker/time";

/** GET /api/export: everything the member has stored, as one long-format CSV. */
export async function GET(request: Request) {
  const userId = await userIdFromRequest(request);
  if (!userId) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const [me] = await db().select().from(users).where(eq(users.id, userId));
  if (!me) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const tz = me.timezone;
  const epoch = new Date(0);
  const [items, logs, checkIns, metrics, quizzes, threads] = await Promise.all([
    getProtocol(userId),
    getDoseLogs(userId, epoch, new Date("9999-12-31T00:00:00Z")),
    getCheckIns(userId, "1970-01-01"),
    getMetrics(userId, epoch),
    db().select().from(quizResults).where(eq(quizResults.userId, userId)).orderBy(asc(quizResults.createdAt)),
    db().select().from(chatThreads).where(eq(chatThreads.userId, userId)),
  ]);
  const messages = threads.length
    ? await db().select().from(chatMessages).where(inArray(chatMessages.threadId, threads.map((t) => t.id))).orderBy(asc(chatMessages.createdAt))
    : [];
  const at = (d: Date) => ({ date: localDate(tz, d), time: localTime(tz, d) });
  const rows: CsvRow[] = [];

  const profile: [string, string | null][] = [
    ["email", me.email], ["name", me.name], ["state", me.state], ["timezone", me.timezone],
    ["phone", me.phone], ["sms_enabled", String(me.smsEnabled)], ["sms_consent_at", me.smsConsentAt?.toISOString() ?? null],
    ["sms_consent_version", me.smsConsentVersion], ["check_in_time", me.checkInTime], ["created_at", me.createdAt.toISOString()],
  ];
  for (const [field, value] of profile) rows.push({ record_type: "profile", field, value });

  for (const i of items) {
    const base = { record_type: "protocol", date: i.startDate, item: i.name };
    rows.push(
      { ...base, field: "dose_as_written", value: i.doseLabel },
      { ...base, field: "days_of_week", value: i.daysOfWeek.join(" ") },
      { ...base, field: "times", value: i.times.join(" ") },
      { ...base, field: "end_date", value: i.endDate },
      { ...base, field: "status", value: i.status },
    );
  }
  const names = new Map(items.map((i) => [i.id, i.name]));
  for (const l of [...logs].sort((a, b) => a.scheduledFor.getTime() - b.scheduledFor.getTime())) {
    rows.push({
      record_type: "dose", ...at(l.scheduledFor), item: names.get(l.protocolItemId), field: "status", value: l.status,
      note: [l.takenAt ? `logged ${l.takenAt.toISOString()}` : "", l.note ?? ""].filter(Boolean).join("; "), source: l.source,
    });
  }
  for (const c of checkIns) {
    for (const s of SCORES) rows.push({ record_type: `check_in_${c.kind}`, date: c.date, field: s.key, value: c[s.key], source: c.source });
    for (const [k, v] of Object.entries((c.extra as Record<string, string> | null) ?? {})) rows.push({ record_type: `check_in_${c.kind}`, date: c.date, field: k, note: v, source: c.source });
    if (c.note) rows.push({ record_type: `check_in_${c.kind}`, date: c.date, field: "note", note: c.note, source: c.source });
  }
  for (const m of metrics) rows.push({ record_type: "metric", ...at(m.recordedAt), field: m.type, value: m.value, unit: m.unit || METRICS[m.type].unit, source: m.source });
  for (const q of quizzes) rows.push({ record_type: "quiz", ...at(q.createdAt), field: "goals", value: q.goalTags.join(" "), note: q.results.map((r) => r.slug).join(" ") });
  for (const m of messages) rows.push({ record_type: "chat", ...at(m.createdAt), field: m.role, note: m.content });

  return new Response(toCsv(rows), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="novari-export-${localDate(tz)}.csv"`,
      "cache-control": "no-store",
    },
  });
}
