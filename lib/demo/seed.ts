/**
 * A demo member with about six weeks of believable history, so every tracker screen has
 * something to show. Dose text is a neutral placeholder: novari never writes a dose.
 */
import { randomBytes, randomUUID } from "node:crypto";
import { inArray } from "drizzle-orm";
import type { Database } from "@/lib/catalog/query";
import { checkIns, doseLogs, metrics, products, protocolItems, sessions, smsMessages, users } from "@/lib/db/schema";
import { SMS_CONSENT_VERSION, smsCopy } from "@/lib/sms/copy";
import { slotsForDay, statusForLog } from "@/lib/tracker/schedule";
import { addDays, localDate, zonedToUtc } from "@/lib/tracker/time";

export const DEMO_DOSE_LABEL = "As written on my label";

/** Small seeded PRNG so a demo looks the same shape every time. */
function rng(seed: number) {
  return () => ((seed = (seed * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32);
}

export async function createDemoMember(database: Database, timezone: string, now = new Date()) {
  const rand = rng(42);
  const id = randomUUID();
  const today = localDate(timezone, now);
  const phone = `+1555${String(Math.floor(Math.random() * 1e7)).padStart(7, "0")}`;
  await database.insert(users).values({
    id,
    email: `demo-${id.slice(0, 8)}@demo.novari.invalid`,
    name: "Alex",
    state: "TX",
    timezone,
    phone,
    smsEnabled: true,
    smsConsentAt: now,
    smsConsentVersion: SMS_CONSENT_VERSION,
    checkInTime: "20:00",
    onboardedAt: now,
    isDemo: true,
  });

  const catalog = await database.select({ id: products.id, slug: products.slug }).from(products).where(inArray(products.slug, ["sleepe", "bpc-157-oral"]));
  const pid = (slug: string) => catalog.find((p) => p.slug === slug)?.id ?? null;
  const items = [
    { productId: pid("bpc-157-oral"), customName: pid("bpc-157-oral") ? null : "Recovery item", daysOfWeek: [0, 1, 2, 3, 4, 5, 6], times: ["08:00"], startDate: addDays(today, -26) },
    { productId: pid("sleepe"), customName: pid("sleepe") ? null : "Sleep item", daysOfWeek: [0, 1, 2, 3, 4, 5, 6], times: ["21:30"], startDate: addDays(today, -12) },
    { productId: null, customName: "Magnesium glycinate", daysOfWeek: [1, 3, 5], times: ["21:30"], startDate: addDays(today, -40) },
  ].map((i) => ({ ...i, id: randomUUID(), userId: id, doseLabel: DEMO_DOSE_LABEL, status: "active" as const, endDate: null }));
  await database.insert(protocolItems).values(items);

  // Dose logs for every past day (today is left open to try logging).
  const logs: (typeof doseLogs.$inferInsert)[] = [];
  for (let d = 40; d >= 1; d--) {
    const date = addDays(today, -d);
    for (const s of slotsForDay(items, date, timezone)) {
      const r = rand();
      if (r < 0.08) continue; // never logged
      const skipped = r < 0.14;
      const takenAt = new Date(s.scheduledFor.getTime() + (r > 0.92 ? 3 : r * 0.6) * 3600_000);
      logs.push({
        protocolItemId: s.item.id,
        userId: id,
        scheduledFor: s.scheduledFor,
        takenAt: skipped ? null : takenAt,
        status: skipped ? "skipped" : statusForLog(s.scheduledFor, takenAt),
        source: rand() < 0.6 ? "sms" : "app",
      });
    }
  }
  if (logs.length) await database.insert(doseLogs).values(logs);

  // Check-ins: a gentle upward drift after the first start, with day-to-day noise.
  const clamp = (n: number) => Math.min(5, Math.max(1, Math.round(n)));
  const rows: (typeof checkIns.$inferInsert)[] = [];
  for (let d = 45; d >= 1; d--) {
    if (rand() < 0.12) continue;
    const lift = d < 26 ? (26 - d) / 26 : 0;
    const n = () => (rand() - 0.5) * 1.4;
    rows.push({
      userId: id,
      date: addDays(today, -d),
      kind: "daily",
      energy: clamp(2.6 + lift * 1.3 + n()),
      sleepQuality: clamp(2.4 + (d < 12 ? 1.4 : lift * 0.6) + n()),
      recovery: clamp(2.5 + lift * 1.4 + n()),
      mood: clamp(3 + lift * 0.8 + n()),
      soreness: clamp(3.6 - lift * 1.4 + n()),
      source: rand() < 0.6 ? "sms" : "app",
      note: d === 20 ? "Long run this morning" : d === 9 ? "Travel day" : null,
    });
  }
  await database.insert(checkIns).values(rows);

  const ms: (typeof metrics.$inferInsert)[] = [];
  for (let d = 45; d >= 1; d--) {
    const day = addDays(today, -d);
    const lift = d < 26 ? (26 - d) / 26 : 0;
    ms.push(
      { userId: id, type: "sleep_minutes", value: Math.round(380 + lift * 35 + (rand() - 0.5) * 60), unit: "min", recordedAt: zonedToUtc(day, "07:00", timezone), source: "manual" },
      { userId: id, type: "resting_hr", value: Math.round(64 - lift * 4 + (rand() - 0.5) * 4), unit: "bpm", recordedAt: zonedToUtc(day, "07:05", timezone), source: "manual" },
      { userId: id, type: "steps", value: Math.round(6500 + rand() * 5000), unit: "steps", recordedAt: zonedToUtc(day, "00:00", timezone), source: "manual" },
    );
    if (d % 3 === 0) ms.push({ userId: id, type: "weight", value: Math.round((189 - (45 - d) * 0.08 + (rand() - 0.5)) * 10) / 10, unit: "lb", recordedAt: zonedToUtc(day, "07:10", timezone), source: "manual" });
  }
  await database.insert(metrics).values(ms);

  // A little text history from yesterday.
  const y = addDays(today, -1);
  const at = (t: string, plus = 0) => new Date(zonedToUtc(y, t, timezone).getTime() + plus * 60_000);
  await database.insert(smsMessages).values([
    { userId: id, direction: "out", body: smsCopy.dose(1), createdAt: at("08:00") },
    { userId: id, direction: "in", body: "1", createdAt: at("08:00", 6) },
    { userId: id, direction: "out", body: smsCopy.loggedDose("taken"), createdAt: at("08:00", 6.01) },
    { userId: id, direction: "out", body: smsCopy.checkIn, createdAt: at("20:00") },
    { userId: id, direction: "in", body: "4 4 3 4 2 good day", createdAt: at("20:00", 11) },
    { userId: id, direction: "out", body: smsCopy.loggedCheckIn, createdAt: at("20:00", 11.01) },
  ]);

  const token = randomBytes(32).toString("hex");
  const expires = new Date(now.getTime() + 24 * 3600_000);
  await database.insert(sessions).values({ sessionToken: token, userId: id, expires });
  return { id, token, expires };
}
