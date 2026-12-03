import { timingSafeEqual } from "node:crypto";
import { db } from "@/lib/db";
import { getReminderProvider } from "@/lib/reminders";
import { runReminders } from "@/lib/reminders/run";

const safeEqual = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

/**
 * Sends due reminder texts. Call every 5 minutes from a scheduler (Vercel Cron, Replit
 * Scheduled Deployments, or any cron) with `Authorization: Bearer $CRON_SECRET`.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return Response.json({ error: "CRON_SECRET is not set" }, { status: 503 });
  if (!safeEqual(request.headers.get("authorization") ?? "", `Bearer ${secret}`)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const result = await runReminders(db(), getReminderProvider());
  return Response.json(result, { headers: { "cache-control": "no-store" } });
}
