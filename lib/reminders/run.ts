/**
 * Sends the reminder texts that are due. Called every few minutes by /api/cron/reminders.
 * Each reminder has a slot key, so overlapping runs never double-send.
 */
import { and, eq, gte, inArray, isNotNull, lte } from "drizzle-orm";
import type { Database } from "@/lib/catalog/query";
import { checkIns, doseLogs, protocolItems, smsReminders, users } from "@/lib/db/schema";
import { smsCopy } from "@/lib/sms/copy";
import { recordSms } from "@/lib/sms/receive";
import { slotsForDay } from "@/lib/tracker/schedule";
import { localDate, localTime, zonedToUtc } from "@/lib/tracker/time";
import type { ReminderProvider } from "./types";

/** Reminders are sent if their time passed within this window (covers a missed cron run or two). */
export const SEND_WINDOW_MS = 30 * 60 * 1000;

export async function runReminders(database: Database, provider: ReminderProvider, now = new Date()) {
  const members = await database
    .select({ id: users.id, phone: users.phone, timezone: users.timezone, checkInTime: users.checkInTime })
    .from(users)
    .where(and(eq(users.smsEnabled, true), isNotNull(users.phone), isNotNull(users.smsConsentAt)));
  const out = { members: members.length, sent: 0, failed: 0 };
  if (!members.length) return out;

  const items = await database
    .select()
    .from(protocolItems)
    .where(and(inArray(protocolItems.userId, members.map((m) => m.id)), eq(protocolItems.status, "active")));

  const send = async (userId: string, phone: string, kind: "dose" | "check_in", slotKey: string, body: string, refs: { protocolItemId: string; scheduledFor: string }[] = []) => {
    const [row] = await database.insert(smsReminders).values({ userId, kind, slotKey, refs, sentAt: now }).onConflictDoNothing().returning({ id: smsReminders.id });
    if (!row) return; // already sent
    try {
      const { messageId } = await provider.send(phone, body);
      await database.update(smsReminders).set({ providerMessageId: messageId }).where(eq(smsReminders.id, row.id));
      await recordSms(database, userId, "out", body, now);
      out.sent++;
    } catch (e) {
      // Remove the claim so the next run retries.
      await database.delete(smsReminders).where(eq(smsReminders.id, row.id));
      out.failed++;
      console.error("reminder send failed", (e as Error).message);
    }
  };

  for (const m of members) {
    const today = localDate(m.timezone, now);
    const due = slotsForDay(
      items.filter((i) => i.userId === m.id),
      today,
      m.timezone,
    ).filter((s) => s.scheduledFor <= now && now.getTime() - s.scheduledFor.getTime() <= SEND_WINDOW_MS);

    if (due.length) {
      const logged = await database
        .select({ protocolItemId: doseLogs.protocolItemId, scheduledFor: doseLogs.scheduledFor })
        .from(doseLogs)
        .where(and(eq(doseLogs.userId, m.id), gte(doseLogs.scheduledFor, due[0].scheduledFor), lte(doseLogs.scheduledFor, now)));
      const open = due.filter((s) => !logged.some((l) => l.protocolItemId === s.item.id && l.scheduledFor.getTime() === s.scheduledFor.getTime()));
      for (const time of [...new Set(open.map((s) => s.time))]) {
        const group = open.filter((s) => s.time === time);
        await send(m.id, m.phone!, "dose", `dose:${today}:${time}`, smsCopy.dose(group.length), group.map((s) => ({ protocolItemId: s.item.id, scheduledFor: s.scheduledFor.toISOString() })));
      }
    }

    const checkInAt = zonedToUtc(today, m.checkInTime, m.timezone);
    if (checkInAt <= now && now.getTime() - checkInAt.getTime() <= SEND_WINDOW_MS && localTime(m.timezone, now) >= m.checkInTime) {
      const [done] = await database
        .select({ id: checkIns.id })
        .from(checkIns)
        .where(and(eq(checkIns.userId, m.id), eq(checkIns.date, today)))
        .limit(1);
      if (!done) await send(m.id, m.phone!, "check_in", `check_in:${today}`, smsCopy.checkIn);
    }
  }
  return out;
}
