import { describe, expect, it } from "vitest";
import { findBannedTerms } from "@/lib/compliance";
import { parseGhlInbound } from "@/lib/reminders/ghl";
import { SMS_CONSENT_TEXT, smsCopy } from "@/lib/sms/copy";
import { normalizePhone, parseReply } from "@/lib/sms/parse";
import { csvCell, toCsv } from "@/lib/tracker/csv";
import { adherence, compareAround, type CheckInPoint } from "@/lib/tracker/insights";
import { metricBatch } from "@/lib/tracker/metrics";
import { cycleDay, slotsForDay, statusForLog, type ScheduleItem } from "@/lib/tracker/schedule";
import { addDays, daysBetween, localDate, localTime, zonedToUtc } from "@/lib/tracker/time";

const item = (o: Partial<ScheduleItem> = {}): ScheduleItem => ({
  id: "a", status: "active", startDate: "2026-11-01", endDate: null, daysOfWeek: [0, 1, 2, 3, 4, 5, 6], times: ["08:00"], ...o,
});

describe("time", () => {
  it("converts local time to UTC across DST", () => {
    expect(zonedToUtc("2026-07-01", "08:00", "America/New_York").toISOString()).toBe("2026-07-01T12:00:00.000Z");
    expect(zonedToUtc("2026-12-01", "08:00", "America/New_York").toISOString()).toBe("2026-12-01T13:00:00.000Z");
    // Day after spring forward (Mar 8 2026) and fall back (Nov 1 2026).
    expect(zonedToUtc("2026-03-09", "08:00", "America/Los_Angeles").toISOString()).toBe("2026-03-09T15:00:00.000Z");
    expect(zonedToUtc("2026-11-02", "08:00", "America/Los_Angeles").toISOString()).toBe("2026-11-02T16:00:00.000Z");
    expect(zonedToUtc("2026-12-01", "20:00", "Pacific/Honolulu").toISOString()).toBe("2026-12-02T06:00:00.000Z");
  });
  it("reads local date and time", () => {
    const at = new Date("2026-12-02T03:30:00Z");
    expect(localDate("America/Los_Angeles", at)).toBe("2026-12-01");
    expect(localTime("America/Los_Angeles", at)).toBe("19:30");
  });
  it("does date arithmetic", () => {
    expect(addDays("2026-02-27", 2)).toBe("2026-03-01");
    expect(daysBetween("2026-11-01", "2026-12-01")).toBe(30);
  });
});

describe("schedule", () => {
  it("lists slots by day of week, dates and status", () => {
    const mwf = item({ daysOfWeek: [1, 3, 5], times: ["20:00", "08:00"] });
    expect(slotsForDay([mwf], "2026-12-02", "UTC").map((s) => s.time)).toEqual(["08:00", "20:00"]); // Wednesday
    expect(slotsForDay([mwf], "2026-12-03", "UTC")).toHaveLength(0); // Thursday
    expect(slotsForDay([item({ status: "paused" })], "2026-12-02", "UTC")).toHaveLength(0);
    expect(slotsForDay([item({ endDate: "2026-12-01" })], "2026-12-02", "UTC")).toHaveLength(0);
    expect(slotsForDay([item({ startDate: "2026-12-05" })], "2026-12-02", "UTC")).toHaveLength(0);
  });
  it("counts the 30-day cycle from the earliest active start", () => {
    expect(cycleDay([item({ startDate: "2026-12-01" })], "2026-12-01")).toEqual({ day: 1, cycle: 1, start: "2026-12-01" });
    expect(cycleDay([item({ startDate: "2026-11-01" }), item({ startDate: "2026-11-20" })], "2026-11-30")?.day).toBe(30);
    expect(cycleDay([item({ startDate: "2026-11-01" })], "2026-12-01")).toEqual({ day: 1, cycle: 2, start: "2026-12-01" });
    expect(cycleDay([item({ status: "ended" })], "2026-12-01")).toBeNull();
    expect(cycleDay([], "2026-12-01")).toBeNull();
  });
  it("marks a log late after 2 hours", () => {
    const t = new Date("2026-12-01T08:00:00Z");
    expect(statusForLog(t, new Date("2026-12-01T09:59:00Z"))).toBe("taken");
    expect(statusForLog(t, new Date("2026-12-01T10:01:00Z"))).toBe("late");
  });
});

describe("insights", () => {
  const pt = (date: string, v: number): CheckInPoint => ({ date, energy: v, sleepQuality: v, recovery: v, mood: v, soreness: v });
  it("compares 14 days before a start with the latest 14 days", () => {
    const points = [pt("2026-10-20", 2), pt("2026-10-30", 3), pt("2026-10-01", 1), pt("2026-11-25", 4), pt("2026-11-30", 5)];
    const [energy] = compareAround(points, "2026-11-01", "2026-11-30");
    expect(energy).toMatchObject({ before: 2.5, recent: 4.5, nBefore: 2, nRecent: 2 });
  });
  it("returns null averages without data", () => {
    expect(compareAround([], "2026-11-01", "2026-11-30")[0]).toMatchObject({ before: null, recent: null });
  });
  it("computes adherence", () => {
    expect(adherence([{ status: "taken" }, { status: "late" }, { status: "skipped" }], 4)).toBe(50);
    expect(adherence([], 0)).toBeNull();
  });
});

describe("sms replies", () => {
  it.each([
    ["1", "taken"], ["Yes!", "taken"], ["done", "taken"], ["✅", "taken"],
    ["2", "skipped"], ["skip", "skipped"], ["No", "skipped"],
    ["STOP", "stop"], ["unsubscribe", "stop"], ["Start", "start"], ["HELP", "help"],
    ["what is this", "unknown"], ["3", "unknown"], ["", "unknown"],
  ])("%s -> %s", (text, kind) => {
    expect(parseReply(text).kind).toBe(kind);
  });
  it("parses check-ins in several formats, with a note", () => {
    for (const t of ["4 3 5 4 2", "4,3,5,4,2", "43542", "4 3 5 4 2."]) {
      expect(parseReply(t)).toEqual({ kind: "check_in", scores: [4, 3, 5, 4, 2], note: null });
    }
    expect(parseReply("4 3 5 4 2 slept badly")).toEqual({ kind: "check_in", scores: [4, 3, 5, 4, 2], note: "slept badly" });
    expect(parseReply("4 3 6 4 2").kind).toBe("unknown");
    expect(parseReply("435421").kind).toBe("unknown");
  });
  it("keeps a note after taken", () => {
    expect(parseReply("1 a bit late")).toEqual({ kind: "taken", note: "a bit late" });
  });
  it("normalizes US phone numbers", () => {
    expect(normalizePhone("(512) 555-0100")).toBe("+15125550100");
    expect(normalizePhone("1-512-555-0100")).toBe("+15125550100");
    expect(normalizePhone("+15125550100")).toBe("+15125550100");
    expect(normalizePhone("555-0100")).toBeNull();
  });
  it("reads GHL webhook payloads", () => {
    expect(parseGhlInbound({ phone: "+15125550100", message: { body: "1" } })).toEqual({ from: "+15125550100", body: "1" });
    expect(parseGhlInbound({ from: "+15125550100", body: "2" })).toEqual({ from: "+15125550100", body: "2" });
    expect(parseGhlInbound({ contact: { phone: "+15125550100" }, message: "4 4 4 4 4" })?.body).toBe("4 4 4 4 4");
    expect(parseGhlInbound({ message: { body: "1" } })).toBeNull();
    expect(parseGhlInbound("nope")).toBeNull();
  });
  it("texts never name products and pass compliance", () => {
    const all = [SMS_CONSENT_TEXT, ...Object.values(smsCopy).map((v) => (typeof v === "function" ? `${v(1 as never)} ${v(2 as never)}` : v))].join("\n");
    expect(findBannedTerms(all)).toEqual([]);
    expect(all).not.toMatch(/peptide|semaglutide|tirzepatide|testosterone|bpc|weight loss|dose of/i);
    expect(smsCopy.loggedDose("skipped")).toMatch(/skipped/);
  });
});

describe("metrics batch", () => {
  const rec = { type: "steps", value: 8000, recordedAt: "2026-12-01T00:00:00-05:00", source: "apple_health" };
  it("accepts valid records and defaults the source", () => {
    const r = metricBatch.parse({ records: [rec, { type: "weight", value: 180, recordedAt: "2026-12-01T07:00:00Z" }] });
    expect(r.records[1].source).toBe("manual");
  });
  it("rejects bad input", () => {
    expect(metricBatch.safeParse({ records: [] }).success).toBe(false);
    expect(metricBatch.safeParse({ records: Array(501).fill(rec) }).success).toBe(false);
    expect(metricBatch.safeParse({ records: [{ ...rec, type: "mood" }] }).success).toBe(false);
    expect(metricBatch.safeParse({ records: [{ ...rec, type: "resting_hr", value: 400 }] }).success).toBe(false);
    expect(metricBatch.safeParse({ records: [{ ...rec, recordedAt: "2026-12-01" }] }).success).toBe(false);
    expect(metricBatch.safeParse({ records: [{ ...rec, source: "fitbit" }] }).success).toBe(false);
  });
});

describe("csv", () => {
  it("quotes and defuses formulas", () => {
    expect(csvCell('say "hi", ok')).toBe('"say ""hi"", ok"');
    expect(csvCell("=HYPERLINK(1)")).toBe("'=HYPERLINK(1)");
    expect(csvCell(-5)).toBe("-5");
    expect(csvCell(null)).toBe("");
    expect(toCsv([{ record_type: "metric", value: 1 }]).split("\r\n")[1]).toBe("metric,,,,,1,,,");
  });
});
