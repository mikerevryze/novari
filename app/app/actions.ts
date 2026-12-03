"use server";

import { and, eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { signOut } from "@/auth";
import { db } from "@/lib/db";
import { checkIns, doseLogs, metrics, products, protocolItems, users } from "@/lib/db/schema";
import { SMS_CONSENT_VERSION } from "@/lib/sms/copy";
import { normalizePhone } from "@/lib/sms/parse";
import { isStateCode } from "@/lib/states";
import { DAY30_QUESTIONS, scoresSchema } from "@/lib/tracker/checkin";
import { METRICS, METRIC_TYPES, type MetricType } from "@/lib/tracker/metrics";
import { statusForLog } from "@/lib/tracker/schedule";
import { memberId } from "@/lib/tracker/session";
import { isDate, isTime, isTimeZone, localDate, zonedToUtc } from "@/lib/tracker/time";

export type ActionResult = { ok: true } | { ok: false; error: string };
const fail = (error: string): ActionResult => ({ ok: false, error });

async function member() {
  const id = await memberId();
  const [u] = await db().select({ id: users.id, timezone: users.timezone, phone: users.phone, smsConsentAt: users.smsConsentAt }).from(users).where(eq(users.id, id));
  if (!u) throw new Error("Not signed in");
  return u;
}

// ---------- protocol ----------

const protocolSchema = z
  .object({
    id: z.string().max(64).optional(),
    productSlug: z.string().max(100).optional(),
    customName: z.string().trim().max(100).optional(),
    doseLabel: z.string().trim().min(1, "Copy the dose from your prescription label.").max(200),
    daysOfWeek: z.array(z.number().int().min(0).max(6)).min(1, "Pick at least one day."),
    times: z.array(z.string().refine(isTime, "Use a time like 08:00.")).min(1, "Add at least one time.").max(6),
    startDate: z.string().refine(isDate, "Pick a start date."),
    endDate: z.string().refine(isDate).nullish(),
  })
  .refine((v) => v.productSlug || v.customName, { message: "Pick from the catalog or enter a name.", path: ["customName"] })
  .refine((v) => !v.endDate || v.endDate >= v.startDate, { message: "End date is before the start date.", path: ["endDate"] });

export async function saveProtocolItem(input: z.input<typeof protocolSchema>): Promise<ActionResult> {
  const me = await member();
  const parsed = protocolSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const v = parsed.data;

  let productId: number | null = null;
  if (v.productSlug) {
    const [p] = await db().select({ id: products.id }).from(products).where(eq(products.slug, v.productSlug));
    if (!p) return fail("That product isn't in the catalog.");
    productId = p.id;
  }
  const values = {
    productId,
    customName: productId ? null : v.customName!,
    doseLabel: v.doseLabel,
    daysOfWeek: [...new Set(v.daysOfWeek)].sort(),
    times: [...new Set(v.times)].sort(),
    startDate: v.startDate,
    endDate: v.endDate ?? null,
  };
  if (v.id) {
    const res = await db()
      .update(protocolItems)
      .set(values)
      .where(and(eq(protocolItems.id, v.id), eq(protocolItems.userId, me.id)))
      .returning({ id: protocolItems.id });
    if (!res.length) return fail("Item not found.");
  } else {
    await db().insert(protocolItems).values({ ...values, userId: me.id });
  }
  refresh();
  return { ok: true };
}

export async function setProtocolStatus(id: string, status: "active" | "paused" | "ended"): Promise<ActionResult> {
  const me = await member();
  if (!["active", "paused", "ended"].includes(status)) return fail("Invalid status.");
  const today = localDate(me.timezone);
  const [item] = await db().select().from(protocolItems).where(and(eq(protocolItems.id, id), eq(protocolItems.userId, me.id)));
  if (!item) return fail("Item not found.");
  await db()
    .update(protocolItems)
    .set({
      status,
      endDate: status === "ended" ? (item.endDate && item.endDate < today ? item.endDate : today) : status === "active" && item.status === "ended" ? null : item.endDate,
    })
    .where(eq(protocolItems.id, id));
  refresh();
  return { ok: true };
}

// ---------- dose logging ----------

export async function logDose(protocolItemId: string, scheduledForIso: string, action: "taken" | "skipped" | "undo"): Promise<ActionResult> {
  const me = await member();
  const scheduledFor = new Date(scheduledForIso);
  if (Number.isNaN(scheduledFor.getTime())) return fail("Invalid time.");
  const [item] = await db().select({ id: protocolItems.id }).from(protocolItems).where(and(eq(protocolItems.id, protocolItemId), eq(protocolItems.userId, me.id)));
  if (!item) return fail("Item not found.");

  if (action === "undo") {
    await db().delete(doseLogs).where(and(eq(doseLogs.protocolItemId, protocolItemId), eq(doseLogs.scheduledFor, scheduledFor)));
  } else {
    const now = new Date();
    const status: "taken" | "late" | "skipped" = action === "skipped" ? "skipped" : statusForLog(scheduledFor, now);
    const values = { status, takenAt: status === "skipped" ? null : now, source: "app" as const };
    await db()
      .insert(doseLogs)
      .values({ protocolItemId, userId: me.id, scheduledFor, ...values })
      .onConflictDoUpdate({ target: [doseLogs.protocolItemId, doseLogs.scheduledFor], set: values });
  }
  refresh();
  return { ok: true };
}

// ---------- check-ins ----------

const checkInSchema = scoresSchema.extend({
  note: z.string().trim().max(1000).optional(),
  kind: z.enum(["daily", "day30"]).default("daily"),
  extra: z.partialRecord(z.enum(DAY30_QUESTIONS.map((q) => q.key) as [string, ...string[]]), z.string().trim().max(2000)).optional(),
});

export async function saveCheckIn(input: z.input<typeof checkInSchema>): Promise<ActionResult> {
  const me = await member();
  const parsed = checkInSchema.safeParse(input);
  if (!parsed.success) return fail("Pick a number from 1 to 5 for each.");
  const { kind, note, extra, ...scores } = parsed.data;
  const values = { ...scores, note: note || null, extra: kind === "day30" ? (Object.fromEntries(Object.entries(extra ?? {}).filter(([, v]) => v)) as Record<string, string>) : null, source: "app" as const };
  await db()
    .insert(checkIns)
    .values({ userId: me.id, date: localDate(me.timezone), kind, ...values })
    .onConflictDoUpdate({ target: [checkIns.userId, checkIns.date, checkIns.kind], set: values });
  refresh();
  return { ok: true };
}

// ---------- metrics (manual entry) ----------

export async function addMetric(input: { type: string; value: number; date: string; time?: string }): Promise<ActionResult> {
  const me = await member();
  if (!METRIC_TYPES.includes(input.type as MetricType)) return fail("Pick what you're logging.");
  const def = METRICS[input.type as MetricType];
  const value = Number(input.value);
  if (!Number.isFinite(value) || value < def.min || value > def.max) return fail(`Enter a value between ${def.min} and ${def.max}.`);
  if (!isDate(input.date)) return fail("Pick a date.");
  const recordedAt = zonedToUtc(input.date, input.time && isTime(input.time) ? input.time : "12:00", me.timezone);
  await db()
    .insert(metrics)
    .values({ userId: me.id, type: input.type as MetricType, value, unit: def.unit, recordedAt, source: "manual" })
    .onConflictDoUpdate({ target: [metrics.userId, metrics.type, metrics.recordedAt, metrics.source], set: { value } });
  refresh();
  return { ok: true };
}

// ---------- settings ----------

const settingsSchema = z.object({
  name: z.string().trim().max(100).optional(),
  state: z.string().optional(),
  timezone: z.string().refine(isTimeZone, "Pick a time zone."),
  phone: z.string().trim().max(30).optional(),
  smsEnabled: z.boolean(),
  checkInTime: z.string().refine(isTime, "Use a time like 20:00."),
});

export async function saveSettings(input: z.input<typeof settingsSchema>): Promise<ActionResult> {
  const me = await member();
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const v = parsed.data;
  const phone = v.phone ? normalizePhone(v.phone) : null;
  if (v.phone && !phone) return fail("Enter a 10-digit US mobile number.");
  if (v.smsEnabled && !phone) return fail("Add a mobile number to get text reminders.");
  if (phone) {
    const [taken] = await db().select({ id: users.id }).from(users).where(eq(users.phone, phone));
    if (taken && taken.id !== me.id) return fail("That number is linked to another account.");
  }
  // Consent is recorded when a number is added or changed: the consent text sits next to the field.
  const newNumber = phone && phone !== me.phone;
  await db()
    .update(users)
    .set({
      name: v.name || null,
      state: isStateCode(v.state) ? v.state : null,
      timezone: v.timezone,
      phone,
      smsEnabled: v.smsEnabled && !!phone,
      checkInTime: v.checkInTime,
      ...(newNumber ? { smsConsentAt: new Date(), smsConsentVersion: SMS_CONSENT_VERSION } : {}),
      ...(!phone ? { smsConsentAt: null, smsConsentVersion: null } : {}),
    })
    .where(eq(users.id, me.id));
  refresh();
  return { ok: true };
}

/** The welcome step after first sign-in: saves the profile and texting choices (or skips them). */
export async function finishWelcome(input: z.input<typeof settingsSchema> | null): Promise<ActionResult> {
  const me = await member();
  if (input) {
    const r = await saveSettings({ ...input, smsEnabled: input.smsEnabled && !!input.phone?.trim() });
    if (!r.ok) return r;
  }
  await db().update(users).set({ onboardedAt: new Date() }).where(eq(users.id, me.id));
  refresh();
  return { ok: true };
}

/** Permanently deletes the member and everything tied to them (rows cascade). */
export async function deleteAccount(confirm: string): Promise<ActionResult> {
  const me = await member();
  if (confirm.trim().toUpperCase() !== "DELETE") return fail('Type DELETE to confirm.');
  await db().delete(users).where(eq(users.id, me.id));
  await signOut({ redirect: false }).catch(() => {});
  redirect("/?deleted=1");
}
