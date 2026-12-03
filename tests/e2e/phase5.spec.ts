import { randomUUID } from "node:crypto";
import { expect, test, type BrowserContext } from "@playwright/test";
import postgres from "postgres";

const DB = process.env.DATABASE_URL ?? "postgres://novari:novari@localhost:5432/novari";
const sql = postgres(DB, { max: 2 });
test.afterAll(() => sql.end());

const CRON = { authorization: "Bearer e2e-cron-secret" };
const HOOK = { "x-novari-webhook-secret": "e2e-webhook-secret" };
const phone = () => `+1555${String(Math.floor(Math.random() * 1e7)).padStart(7, "0")}`;

/** A signed-in member, created straight in the database. */
async function member(context: BrowserContext, baseURL: string, extra: Record<string, unknown> = {}) {
  const id = randomUUID();
  const token = randomUUID();
  await sql`insert into "user" ${sql({ id, email: `p5-${id}@example.com`, timezone: "UTC", onboarded_at: new Date(), ...extra })}`;
  await sql`insert into session ("sessionToken", "userId", expires) values (${token}, ${id}, now() + interval '1 day')`;
  await context.addCookies([{ name: "authjs.session-token", value: token, url: baseURL }]);
  return { id, token };
}

const hhmm = (d: Date) => d.toISOString().slice(11, 16);

test.describe("phase 5 member tracker at 390px", () => {
  test("signed-out visitors are sent to sign in, which sends a link", async ({ page }) => {
    await page.goto("/app/insights");
    await expect(page).toHaveURL(/\/signin\?next=%2Fapp%2Finsights/);
    await page.getByLabel("Email").fill(`p5-signin-${randomUUID()}@example.com`);
    await page.getByRole("button", { name: "Email me a sign-in link" }).click();
    await expect(page.getByText(/check your email/i)).toBeVisible();
  });

  test("add a protocol item, log a dose, check in, add a metric", async ({ page, context, baseURL }) => {
    await member(context, baseURL!);
    await page.goto("/app");
    await expect(page.getByRole("link", { name: "Add to your protocol" })).toBeVisible();

    await page.goto("/app/protocol");
    // With an empty protocol the add form is already open.
    await expect(page.getByRole("heading", { name: "Add an item" })).toBeVisible();
    await page.getByRole("radio", { name: "Something else" }).click();
    await page.getByLabel("Name").fill("Magnesium");
    const dose = page.getByLabel("As written on your prescription");
    await expect(dose).toBeVisible();
    await expect(page.getByText("novari never suggests a dose")).toBeVisible();
    await dose.fill("200 mg at night");
    await page.getByRole("button", { name: "Add to protocol" }).click();
    await expect(page.getByRole("heading", { name: "Magnesium" })).toBeVisible();
    await expect(page.getByText("200 mg at night")).toBeVisible();

    await page.goto("/app");
    await expect(page.getByText("Cycle 1 · Day")).toBeVisible();
    await page.getByRole("button", { name: /^Log Magnesium/ }).click();
    await expect(page.getByText(/^Logged/).first()).toBeVisible();
    await expect(page.getByText("1 of 1 logged today")).toBeVisible();

    for (const [label, n] of [["Energy", 4], ["Sleep", 3], ["Recovery", 5], ["Mood", 4], ["Soreness", 2]] as const) {
      await page.getByRole("radio", { name: new RegExp(`^${label}\\S* ${n}$`) }).first().click();
    }
    await page.getByRole("button", { name: "Save check-in" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Saved" })).toBeVisible();

    await page.goto("/app/log");
    await page.getByLabel("Measurement", { exact: true }).selectOption("weight");
    await page.getByLabel("Value", { exact: true }).fill("182.4");
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await expect(page.getByText(/182\.4/).first()).toBeVisible();
    await expect(page.getByText(/^(Taken|Late)$/).first()).toBeVisible();

    await page.goto("/app/insights");
    await expect(page.getByRole("heading", { name: "Insights." })).toBeVisible();
    await expect(page.getByRole("figure").filter({ hasText: "Energy" })).toBeVisible();
    await expect(page.getByRole("figure").filter({ hasText: "Weight" })).toBeVisible();
    await expect(page.getByText(/Started Magnesium/)).toBeVisible();
  });

  test("insights compares before and after a start, labeled as the member's own data", async ({ page, context, baseURL }) => {
    const { id } = await member(context, baseURL!);
    await sql`insert into protocol_items (id, user_id, custom_name, dose_label, days_of_week, times, start_date, status)
      values (${randomUUID()}, ${id}, 'Zinc', 'as labeled', '{0,1,2,3,4,5,6}', '{08:00}', current_date - 10, 'active')`;
    for (let d = 1; d <= 20; d++) {
      const v = d > 10 ? 2 : 4;
      await sql`insert into check_ins (user_id, date, kind, energy, sleep_quality, recovery, mood, soreness)
        values (${id}, current_date - ${d}::int, 'daily', ${v}, ${v}, ${v}, ${v}, ${v})`;
    }
    await page.goto("/app/insights");
    const card = page.getByRole("region", { name: "Before and after Zinc" });
    await expect(card).toContainText("not evidence");
    await expect(card.getByRole("row", { name: /Energy/ })).toContainText("2");
    await expect(card.getByRole("row", { name: /Energy/ })).toContainText("4");
  });

  test("settings saves a phone with consent; texts log doses and check-ins", async ({ page, context, baseURL, request }) => {
    const { id } = await member(context, baseURL!);
    const num = phone();
    await page.goto("/app/settings#texts");
    await expect(page.getByText(/Reply STOP to opt out/).first()).toBeVisible();
    await page.getByLabel("Mobile number").fill(num.slice(2));
    await page.getByLabel("Send me text reminders").check();
    await page.getByRole("button", { name: "Save settings" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Saved" })).toBeVisible();
    const [u] = await sql`select phone, sms_enabled, sms_consent_at, sms_consent_version from "user" where id = ${id}`;
    expect(u).toMatchObject({ phone: num, sms_enabled: true, sms_consent_version: "2026-12-v1" });
    expect(u.sms_consent_at).not.toBeNull();

    // A dose due two minutes ago. Run the reminder job, then reply 1.
    const itemId = randomUUID();
    const due = new Date(Date.now() - 2 * 60_000);
    await sql`insert into protocol_items (id, user_id, custom_name, dose_label, days_of_week, times, start_date, status)
      values (${itemId}, ${id}, 'Item', 'x', '{0,1,2,3,4,5,6}', ${`{${hhmm(due)}}`}, current_date - 1, 'active')`;
    expect((await request.get("/api/cron/reminders")).status()).toBe(401);
    const run = await request.get("/api/cron/reminders", { headers: CRON });
    expect(run.ok()).toBeTruthy();
    const sent = await sql`select kind, slot_key from sms_reminders where user_id = ${id}`;
    expect(sent.map((s) => s.kind)).toContain("dose");
    // Running again does not double-send.
    await request.get("/api/cron/reminders", { headers: CRON });
    expect((await sql`select count(*)::int as n from sms_reminders where user_id = ${id} and kind = 'dose'`)[0].n).toBe(1);

    expect((await request.post("/api/sms/inbound", { data: { phone: num, message: { body: "1" } } })).status()).toBe(401);
    const taken = await request.post("/api/sms/inbound", { headers: HOOK, data: { phone: num, message: { body: "1" } } });
    expect(await taken.json()).toEqual({ ok: true, action: "taken" });
    const [log] = await sql`select status, source from dose_logs where protocol_item_id = ${itemId}`;
    expect(log).toMatchObject({ status: "taken", source: "sms" });

    const checkIn = await request.post("/api/sms/inbound", { headers: HOOK, data: { phone: num, message: { body: "4 3 5 4 2 good day" } } });
    expect((await checkIn.json()).action).toBe("check_in");
    const [c] = await sql`select energy, sleep_quality, soreness, note, source from check_ins where user_id = ${id} and kind = 'daily'`;
    expect(c).toMatchObject({ energy: 4, sleep_quality: 3, soreness: 2, note: "good day", source: "sms" });

    await page.goto("/app");
    await expect(page.getByText(/^Logged/).first()).toBeVisible();
    await page.goto("/app/log");
    await expect(page.getByText("by text").first()).toBeVisible();

    const stop = await request.post("/api/sms/inbound", { headers: HOOK, data: { phone: num, message: { body: "STOP" } } });
    expect((await stop.json()).action).toBe("stop");
    expect((await sql`select sms_enabled from "user" where id = ${id}`)[0].sms_enabled).toBe(false);
  });

  test("metrics batch is authenticated, idempotent and capped at 500", async ({ request, context, baseURL }) => {
    const { id, token } = await member(context, baseURL!);
    const rec = { type: "steps", value: 8000, recordedAt: "2026-12-01T00:00:00-05:00", source: "apple_health" };
    expect((await request.post("/api/metrics/batch", { data: { records: [rec] }, headers: { cookie: "" } })).status()).toBe(401);
    const auth = { authorization: `Bearer ${token}` };
    const first = await request.post("/api/metrics/batch", { headers: auth, data: { records: [rec, { ...rec, type: "resting_hr", value: 58 }] } });
    expect(await first.json()).toEqual({ received: 2, upserted: 2 });
    await request.post("/api/metrics/batch", { headers: auth, data: { records: [{ ...rec, value: 9000 }] } });
    const rows = await sql`select value from metrics where user_id = ${id} and type = 'steps'`;
    expect(rows.map((r) => r.value)).toEqual([9000]);
    expect((await request.post("/api/metrics/batch", { headers: auth, data: { records: Array(501).fill(rec) } })).status()).toBe(400);
  });

  test("30-day check-in leads to a printable summary", async ({ page, context, baseURL }) => {
    await member(context, baseURL!, { name: "Sam" });
    await page.goto("/app/check-in");
    for (const label of ["Energy", "Sleep", "Recovery", "Mood", "Soreness"]) {
      await page.getByRole("radio", { name: new RegExp(`^${label}\\S* 3$`) }).first().click();
    }
    await page.getByLabel("Questions for your provider").fill("Is my timing right?");
    await page.getByRole("button", { name: "Save 30-day check-in" }).click();
    await page.getByRole("link", { name: "View summary" }).click();
    await expect(page).toHaveURL(/\/app\/summary$/);
    const summary = page.getByRole("article");
    await expect(summary.getByRole("heading", { name: "30-day summary" })).toBeVisible();
    await expect(summary.getByText("Is my timing right?")).toBeVisible();
    await expect(page.getByRole("button", { name: "Save as PDF" })).toBeVisible();
    await page.emulateMedia({ media: "print" });
    await expect(page.getByRole("navigation", { name: "Tracker" })).toBeHidden();
    await expect(page.getByRole("button", { name: "Save as PDF" })).toBeHidden();
  });

  test("CSV export, then delete account removes everything", async ({ page, context, baseURL }) => {
    const { id } = await member(context, baseURL!);
    await sql`insert into metrics (user_id, type, value, unit, recorded_at, source) values (${id}, 'weight', 180, 'lb', now(), 'manual')`;
    await page.goto("/app/settings");
    const download = page.waitForEvent("download");
    await page.getByRole("link", { name: "Download my data" }).click();
    const file = await download;
    expect(file.suggestedFilename()).toMatch(/^novari-export-\d{4}-\d{2}-\d{2}\.csv$/);
    const text = await (await file.createReadStream()).toArray().then((c) => Buffer.concat(c).toString());
    expect(text.split("\r\n")[0]).toBe("record_type,date,time,item,field,value,unit,note,source");
    expect(text).toContain("metric,");
    expect(text).toContain("weight,180,lb");

    await page.getByRole("button", { name: "Delete my account" }).click();
    await page.getByLabel("Type DELETE to confirm").fill("delete");
    await page.getByRole("button", { name: "Delete permanently" }).click();
    await expect(page).toHaveURL(/\/\?deleted=1$/);
    expect((await sql`select count(*)::int as n from "user" where id = ${id}`)[0].n).toBe(0);
    expect((await sql`select count(*)::int as n from metrics where user_id = ${id}`)[0].n).toBe(0);
  });

  test("member pages load nothing from third parties", async ({ page, context, baseURL }) => {
    await member(context, baseURL!);
    const outside: string[] = [];
    page.on("request", (r) => {
      if (!r.url().startsWith(baseURL!) && !r.url().startsWith("data:")) outside.push(r.url());
    });
    for (const p of ["/app", "/app/protocol", "/app/log", "/app/insights", "/app/settings", "/app/summary"]) {
      await page.goto(p);
      await expect(page.getByRole("heading").first()).toBeVisible();
    }
    expect(outside).toEqual([]);
  });

  test("first sign-in shows the welcome step, which saves phone consent", async ({ page, context, baseURL }) => {
    const { id } = await member(context, baseURL!, { onboarded_at: null });
    await page.goto("/app");
    await expect(page).toHaveURL(/\/app\/welcome$/);
    await expect(page.getByText(/agree to get automated reminder texts/)).toBeVisible();
    const num = phone();
    await page.getByLabel("First name").fill("Jo");
    await page.getByLabel("Mobile number").fill(num.slice(2));
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page).toHaveURL(/\/app\/protocol$/);
    const [u] = await sql`select name, phone, sms_enabled, sms_consent_version, onboarded_at from "user" where id = ${id}`;
    expect(u).toMatchObject({ name: "Jo", phone: num, sms_enabled: true, sms_consent_version: "2026-12-v1" });
    expect(u.onboarded_at).not.toBeNull();
    await page.goto("/app");
    await expect(page).toHaveURL(/\/app$/);
  });

  test("text simulator: reminder now, reply 1, the dose is logged", async ({ page, context, baseURL }) => {
    const { id } = await member(context, baseURL!, { phone: phone(), sms_enabled: true, sms_consent_at: new Date() });
    const itemId = randomUUID();
    await sql`insert into protocol_items (id, user_id, custom_name, dose_label, days_of_week, times, start_date, status)
      values (${itemId}, ${id}, 'Item', 'x', '{0,1,2,3,4,5,6}', '{12:00}', current_date, 'active')`;
    await page.goto("/app/texts");
    await page.getByRole("button", { name: "Text me a dose reminder" }).click();
    const convo = page.getByRole("region", { name: "Conversation" });
    await expect(convo).toContainText("Time for your scheduled dose");
    await page.getByLabel("Reply as a text").fill("1");
    await page.getByRole("button", { name: "Send" }).click();
    await expect(convo).toContainText("Logged");
    expect((await sql`select source from dose_logs where protocol_item_id = ${itemId}`)[0]?.source).toBe("sms");
    await page.getByRole("button", { name: "4 3 5 4 2 · check-in" }).click();
    await page.getByRole("button", { name: "Send" }).click();
    await expect(convo).toContainText("Check-in logged");
  });

  test("demo opens a signed-in member with sample history", async ({ page }) => {
    await page.goto("/demo");
    await page.getByRole("button", { name: "Open the demo" }).click();
    await expect(page).toHaveURL(/\/app$/);
    await expect(page.getByText(/Cycle \d+ · Day/)).toBeVisible();
    await page.goto("/app/insights");
    await expect(page.getByRole("region", { name: /Before and after/ }).first()).toBeVisible();
    await page.goto("/app/texts");
    await expect(page.getByRole("region", { name: "Conversation" })).toContainText("4 4 3 4 2 good day");
    await expect(page.getByText(/As written on my label/).first()).toBeHidden(); // not on this page
    await page.goto("/app/protocol");
    await expect(page.getByText("As written on my label").first()).toBeVisible();
  });
});
