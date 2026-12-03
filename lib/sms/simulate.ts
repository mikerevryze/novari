/**
 * "Text me now" for the demo and for testing without waiting for a scheduled time.
 * Sends a real reminder through the provider and records it like the scheduler does,
 * so the member's reply is matched exactly as it would be in production.
 */
import { and, eq, gte, lt } from "drizzle-orm";
import type { Database } from "@/lib/catalog/query";
import { doseLogs, protocolItems, smsReminders } from "@/lib/db/schema";
import { getReminderProvider } from "@/lib/reminders";
import type { ReminderProvider } from "@/lib/reminders/types";
import { slotsForDay } from "@/lib/tracker/schedule";
import { addDays, localDate, zonedToUtc } from "@/lib/tracker/time";
import { smsCopy } from "./copy";
import { recordSms } from "./receive";

type Member = { id: string; phone: string; timezone: string };

export async function sendReminderNow(database: Database, provider: ReminderProvider, me: Member, kind: "dose" | "check_in", now = new Date()) {
  let body = smsCopy.checkIn;
  let refs: { protocolItemId: string; scheduledFor: string }[] = [];
  if (kind === "dose") {
    const today = localDate(me.timezone, now);
    const items = await database.select().from(protocolItems).where(and(eq(protocolItems.userId, me.id), eq(protocolItems.status, "active")));
    const slots = slotsForDay(items, today, me.timezone);
    const logged = await database
      .select({ protocolItemId: doseLogs.protocolItemId, scheduledFor: doseLogs.scheduledFor })
      .from(doseLogs)
      .where(and(eq(doseLogs.userId, me.id), gte(doseLogs.scheduledFor, zonedToUtc(today, "00:00", me.timezone)), lt(doseLogs.scheduledFor, zonedToUtc(addDays(today, 1), "00:00", me.timezone))));
    const open = slots.filter((s) => !logged.some((l) => l.protocolItemId === s.item.id && l.scheduledFor.getTime() === s.scheduledFor.getTime()));
    if (!open.length) return { ok: false as const, error: slots.length ? "Everything scheduled today is already logged." : "Nothing is scheduled today. Add an item to your protocol first." };
    // The open time closest to now; everything due at that time goes in one text, like the scheduler.
    const nearest = open.reduce((a, b) => (Math.abs(b.scheduledFor.getTime() - now.getTime()) < Math.abs(a.scheduledFor.getTime() - now.getTime()) ? b : a));
    const group = open.filter((s) => s.time === nearest.time);
    body = smsCopy.dose(group.length);
    refs = group.map((s) => ({ protocolItemId: s.item.id, scheduledFor: s.scheduledFor.toISOString() }));
  }
  await provider.send(me.phone, body);
  await database.insert(smsReminders).values({ userId: me.id, kind, slotKey: `now:${kind}:${now.getTime()}`, refs, sentAt: now });
  await recordSms(database, me.id, "out", body, now);
  return { ok: true as const };
}

/** The in-app simulator runs with the console provider (no carrier yet) or for demo accounts. */
export function simulatorEnabled(isDemo: boolean) {
  return isDemo || getReminderProvider().id === "console";
}
