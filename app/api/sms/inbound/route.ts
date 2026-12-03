import { timingSafeEqual } from "node:crypto";
import { db } from "@/lib/db";
import { getReminderProvider } from "@/lib/reminders";
import { parseGhlInbound } from "@/lib/reminders/ghl";
import { handleInbound } from "@/lib/sms/inbound";

const safeEqual = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

/**
 * Inbound texts from GoHighLevel. In GHL, a workflow with the "Customer Replied" trigger posts to
 * this URL with the header `x-novari-webhook-secret: $SMS_WEBHOOK_SECRET`. See docs/sms-reminders.md.
 * The reply ("Logged ✓") goes back out through the reminder provider.
 */
export async function POST(request: Request) {
  const secret = process.env.SMS_WEBHOOK_SECRET;
  if (!secret) return Response.json({ error: "SMS_WEBHOOK_SECRET is not set" }, { status: 503 });
  if (!safeEqual(request.headers.get("x-novari-webhook-secret") ?? "", secret)) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const msg = parseGhlInbound(await request.json().catch(() => null));
  if (!msg) return Response.json({ error: "Missing phone or message" }, { status: 400 });

  const result = await handleInbound(db(), msg);
  try {
    await getReminderProvider().send(msg.from, result.reply);
  } catch (e) {
    console.error("sms reply failed", (e as Error).message);
  }
  // Return only the action, never the member's data.
  return Response.json({ ok: true, action: result.action });
}
