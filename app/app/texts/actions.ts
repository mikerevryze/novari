"use server";

import { eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { getReminderProvider } from "@/lib/reminders";
import { receiveText } from "@/lib/sms/receive";
import { sendReminderNow, simulatorEnabled } from "@/lib/sms/simulate";
import { memberId } from "@/lib/tracker/session";

type Result = { ok: true } | { ok: false; error: string };

async function me() {
  const id = await memberId();
  const [u] = await db().select({ id: users.id, phone: users.phone, timezone: users.timezone, isDemo: users.isDemo }).from(users).where(eq(users.id, id));
  if (!u) throw new Error("Not signed in");
  if (!simulatorEnabled(u.isDemo)) throw new Error("The text simulator is off");
  return u;
}

/** Acts as if the member texted `body` from their phone. */
export async function sendTestText(body: string): Promise<Result> {
  const u = await me();
  if (!u.phone) return { ok: false, error: "Add your mobile number in Settings first." };
  const text = body.trim().slice(0, 500);
  if (!text) return { ok: false, error: "Type a reply." };
  await receiveText(db(), getReminderProvider(), { from: u.phone, body: text });
  refresh();
  return { ok: true };
}

/** Sends a dose or check-in reminder right now instead of waiting for its time. */
export async function textMeNow(kind: "dose" | "check_in"): Promise<Result> {
  const u = await me();
  if (!u.phone) return { ok: false, error: "Add your mobile number in Settings first." };
  const r = await sendReminderNow(db(), getReminderProvider(), { id: u.id, phone: u.phone, timezone: u.timezone }, kind);
  refresh();
  return r;
}
