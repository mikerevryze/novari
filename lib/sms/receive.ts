/**
 * One inbound text, end to end: apply it to the member's log, send the reply, and keep both
 * in the conversation history. Used by the GHL webhook and the in-app text simulator.
 */
import type { Database } from "@/lib/catalog/query";
import { smsMessages } from "@/lib/db/schema";
import type { ReminderProvider } from "@/lib/reminders/types";
import { handleInbound } from "./inbound";

export async function recordSms(database: Database, userId: string, direction: "in" | "out", body: string, at = new Date()) {
  await database.insert(smsMessages).values({ userId, direction, body, createdAt: at });
}

export async function receiveText(database: Database, provider: ReminderProvider, msg: { from: string; body: string }, now = new Date()) {
  const result = await handleInbound(database, msg, now);
  if (result.userId) await recordSms(database, result.userId, "in", msg.body.slice(0, 1000), now);
  try {
    await provider.send(msg.from, result.reply);
    // A millisecond later so the reply always sorts after the message it answers.
    if (result.userId) await recordSms(database, result.userId, "out", result.reply, new Date(now.getTime() + 1));
  } catch (e) {
    console.error("sms reply failed", (e as Error).message);
  }
  return result;
}
