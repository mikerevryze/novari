/**
 * Applies a member's text reply to their tracker. Uses an injected database so the API route,
 * scripts and tests share it.
 */
import { and, desc, eq, gt, isNull, isNotNull } from "drizzle-orm";
import type { Database } from "@/lib/catalog/query";
import { checkIns, doseLogs, smsReminders, users } from "@/lib/db/schema";
import { statusForLog } from "@/lib/tracker/schedule";
import { localDate } from "@/lib/tracker/time";
import { smsCopy } from "./copy";
import { normalizePhone, parseReply } from "./parse";

/** A reply answers the most recent reminder sent within this window. */
export const REPLY_WINDOW_MS = 12 * 60 * 60 * 1000;

export type InboundResult = { userId: string | null; action: string; reply: string };

export async function handleInbound(database: Database, msg: { from: string; body: string }, now = new Date()): Promise<InboundResult> {
  const phone = normalizePhone(msg.from);
  const [user] = phone
    ? await database
        .select({ id: users.id, timezone: users.timezone, smsConsentAt: users.smsConsentAt })
        .from(users)
        .where(eq(users.phone, phone))
    : [];
  if (!user) return { userId: null, action: "unknown_number", reply: smsCopy.unknownNumber };

  const reply = parseReply(msg.body);
  switch (reply.kind) {
    case "stop":
      await database.update(users).set({ smsEnabled: false }).where(eq(users.id, user.id));
      return { userId: user.id, action: "stop", reply: smsCopy.stopped };
    case "start":
      if (!user.smsConsentAt) return { userId: user.id, action: "start_no_consent", reply: smsCopy.unknownNumber };
      await database.update(users).set({ smsEnabled: true }).where(eq(users.id, user.id));
      return { userId: user.id, action: "start", reply: smsCopy.started };
    case "help":
      return { userId: user.id, action: "help", reply: smsCopy.help };
    case "unknown":
      return { userId: user.id, action: "unknown", reply: smsCopy.unknown };
    case "check_in": {
      const [energy, sleepQuality, recovery, mood, soreness] = reply.scores;
      const values = { energy, sleepQuality, recovery, mood, soreness, note: reply.note, source: "sms" as const };
      await database
        .insert(checkIns)
        .values({ userId: user.id, date: localDate(user.timezone, now), kind: "daily", ...values })
        .onConflictDoUpdate({ target: [checkIns.userId, checkIns.date, checkIns.kind], set: values });
      await database
        .update(smsReminders)
        .set({ answeredAt: now })
        .where(and(eq(smsReminders.userId, user.id), eq(smsReminders.kind, "check_in"), isNull(smsReminders.answeredAt)));
      return { userId: user.id, action: "check_in", reply: smsCopy.loggedCheckIn };
    }
    case "taken":
    case "skipped": {
      const [pending] = await database
        .select()
        .from(smsReminders)
        .where(
          and(
            eq(smsReminders.userId, user.id),
            eq(smsReminders.kind, "dose"),
            isNull(smsReminders.answeredAt),
            isNotNull(smsReminders.sentAt),
            gt(smsReminders.sentAt, new Date(now.getTime() - REPLY_WINDOW_MS)),
          ),
        )
        .orderBy(desc(smsReminders.sentAt))
        .limit(1);
      if (!pending || !pending.refs.length) return { userId: user.id, action: "no_pending", reply: smsCopy.noPending };

      let status: "taken" | "late" | "skipped" = "skipped";
      for (const ref of pending.refs) {
        const scheduledFor = new Date(ref.scheduledFor);
        status = reply.kind === "skipped" ? "skipped" : statusForLog(scheduledFor, now);
        const values = { status, takenAt: status === "skipped" ? null : now, note: reply.note, source: "sms" as const };
        await database
          .insert(doseLogs)
          .values({ protocolItemId: ref.protocolItemId, userId: user.id, scheduledFor, ...values })
          .onConflictDoUpdate({ target: [doseLogs.protocolItemId, doseLogs.scheduledFor], set: values });
      }
      await database.update(smsReminders).set({ answeredAt: now }).where(eq(smsReminders.id, pending.id));
      return { userId: user.id, action: status, reply: smsCopy.loggedDose(status) };
    }
  }
}
