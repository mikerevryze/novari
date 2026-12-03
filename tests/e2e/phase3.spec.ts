import { expect, test, type Page } from "@playwright/test";
import postgres from "postgres";

const DB = process.env.DATABASE_URL ?? "postgres://novari:novari@localhost:5432/novari";
const TOTAL = 14; // Two goals picked, so "If you could only fix one?" is asked.
const counter = (n: number, total = TOTAL) => `${String(n).padStart(2, "0")} / ${String(total).padStart(2, "0")}`;

async function answerAll(page: Page, opts: { forms?: string[] } = {}) {
  await page.goto("/quiz?retake=1");
  await page.getByRole("button", { name: "Find my type" }).click();
  await page.getByLabel("State").selectOption("TX");
  await page.getByRole("button", { name: "Continue" }).click();
  // Single-choice answers auto-advance, so wait for each screen's counter first.
  const pick = async (n: number, name: string | RegExp, exact = false) => {
    await expect(page.getByText(counter(n))).toBeVisible();
    await page.getByRole("radio", { name, exact }).click();
  };
  const multi = async (n: number, names: (string | RegExp)[]) => {
    if (n > 4) await expect(page.getByText(counter(n))).toBeVisible();
    for (const name of names) await page.getByRole("checkbox", { name }).click();
    await page.getByRole("button", { name: /^(Continue|Skip)/ }).click();
  };
  await expect(page.getByText(counter(2, 13))).toBeVisible();
  await page.getByRole("radio", { name: "40 to 49" }).click();
  await expect(page.getByText(counter(3, 13))).toBeVisible();
  await page.getByRole("radio", { name: "Male", exact: true }).click();
  await expect(page.getByText(counter(4, 13))).toBeVisible();
  await multi(4, [/^Recovery/, /^Sleep/]);
  await pick(5, /^Recovery/);
  await multi(6, ["I stay sore for days"]);
  await pick(7, /^3 to 4 days a week/);
  await pick(8, "7 to 8 hours");
  await pick(9, /^Manageable/);
  await multi(10, (opts.forms ?? ["Small at-home injections", "Tablets or capsules", "Drops or melts"]).map((f) => new RegExp(`^${f}`)));
  await pick(11, "Nope");
  await multi(12, ["Peptides"]);
  await multi(13, ["Seeing results", "A simple routine"]);
  await pick(14, /^Ready now/);
  await expect(page.getByText("Building your type…")).toBeVisible();
}

test.describe("phase 3 quiz at 390px", () => {
  test("back button returns to the previous question and keeps answers", async ({ page }) => {
    await page.goto("/quiz?retake=1");
    await page.getByRole("button", { name: "Find my type" }).click();
    await page.getByLabel("State").selectOption("CA");
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("radio", { name: "30 to 39" }).click();
    await expect(page.getByText(counter(3, 13))).toBeVisible();
    await page.getByRole("button", { name: "Back" }).click();
    await expect(page.getByText(counter(2, 13))).toBeVisible();
    await expect(page.getByRole("radio", { name: "30 to 39" })).toHaveAttribute("aria-checked", "true");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });

  test("goals are multi-select, capped at 3, and 'none' clears the rest", async ({ page }) => {
    await page.goto("/quiz?retake=1");
    await page.getByRole("button", { name: "Find my type" }).click();
    await page.getByLabel("State").selectOption("TX");
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("radio", { name: "40 to 49" }).click();
    await page.getByRole("radio", { name: "Male", exact: true }).click();
    for (const g of ["Recovery", "Sleep", "Energy", "Hair"]) await page.getByRole("checkbox", { name: new RegExp(`^${g}`) }).click();
    await expect(page.getByRole("checkbox", { checked: true })).toHaveCount(3);
    await expect(page.getByRole("checkbox", { name: /^Recovery/ })).toHaveAttribute("aria-checked", "false");
    await expect(page.getByRole("button", { name: "Continue · 3 picked" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });

  test("reveals a Novari type, then 3 results worth discussing, with share buttons", async ({ page }) => {
    await answerAll(page);
    await expect(page.getByRole("figure", { name: /^Novari type: The All-In Rebuilder/ })).toBeVisible();
    await expect(page.getByRole("heading", { name: /matches are ready/ })).toBeVisible();
    await page.getByRole("button", { name: "Skip and see my results" }).click();
    await expect(page).toHaveURL(/\/quiz\/results$/);
    await expect(page.getByRole("heading", { name: "Send it to your friends." })).toBeVisible();
    const text = page.getByRole("link", { name: "Text a friend" });
    await expect(text).toHaveAttribute("href", /^sms:.*quiz%2Ftype%2Fall-in-rebuilder/);
    await expect(page.getByRole("heading", { name: "Worth discussing with a provider" })).toBeVisible();
    await expect(page.locator("ol > li")).toHaveCount(3);
    await expect(page.getByText("Start with a baseline")).toBeVisible();
    await expect(page.getByText(/recommend/i)).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });

  test("no injections means no injectable results", async ({ page }) => {
    await answerAll(page, { forms: ["Tablets or capsules", "Drops or melts", "Creams or patches"] });
    await page.getByRole("button", { name: "Skip and see my results" }).click();
    await expect(page.locator("ol > li")).not.toHaveCount(0);
    await expect(page.locator("ol > li", { hasText: /as an injection/ })).toHaveCount(0);
  });

  test("a shared type page shows the type only and invites friends to take the quiz", async ({ page }) => {
    await page.goto("/quiz/type/wired-night-owl");
    await expect(page.getByRole("figure", { name: /The Wired Night Owl/ })).toBeVisible();
    await page.getByRole("link", { name: "Find my type" }).click();
    await expect(page).toHaveURL(/\/quiz/);
    // Streamed pages keep a 200 status; the not-found UI renders instead of a card.
    await page.goto("/quiz/type/not-a-type");
    await expect(page.getByText(/could not be found/i)).toBeVisible();
    await expect(page.getByRole("figure")).toHaveCount(0);
  });

  test("saving by email stores contact info, goals, results and the type only, then sends a magic link", async ({ page }) => {
    const email = `e2e+${Date.now()}@example.com`;
    await answerAll(page);
    const digits = String(Date.now()).slice(-7);
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Mobile number").fill(`(512) ${digits.slice(0, 3)}-${digits.slice(3)}`);
    await expect(page.getByText(/Reply STOP to opt out/)).toBeVisible();
    await page.getByRole("button", { name: "Email my results" }).click();
    await expect(page).toHaveURL(/\/quiz\/results\?sent=1/);
    await expect(page.getByRole("status").filter({ hasText: "Check your inbox" })).toContainText(`Check your inbox at ${email}`);

    const sql = postgres(DB, { max: 1 });
    try {
      const [user] = await sql`select id, state, marketing_opt_in, phone, sms_enabled, sms_consent_at, sms_consent_version from "user" where email = ${email}`;
      expect(user.state).toBe("TX");
      expect(user.phone).toBe(`+1512${digits}`);
      expect(user.sms_consent_at).not.toBeNull();
      expect(user.sms_consent_version).toBeTruthy();
      expect(user.sms_enabled).toBe(false);
      expect(user.marketing_opt_in).toBe(false);
      const rows = await sql`select * from quiz_results where user_id = ${user.id}`;
      expect(rows).toHaveLength(1);
      expect(rows[0].goal_tags).toEqual(["recovery", "sleep"]);
      expect(rows[0].results).toHaveLength(3);
      expect(rows[0].profile).toEqual({ type: "all-in-rebuilder", timeline: "now", priorities: ["results", "simple"] });
      expect(Object.keys(rows[0]).sort()).toEqual(
        ["baseline_lab", "created_at", "goal_tags", "id", "profile", "results", "state", "studio", "user_id", "utm"].sort(),
      );
      const tokens = await sql`select count(*)::int as n from "verificationToken" where identifier = ${email}`;
      expect(tokens[0].n).toBe(1);
    } finally {
      await sql.end();
    }
  });

  test("bad email or phone shows an inline error", async ({ page }) => {
    await answerAll(page);
    await page.getByLabel("Email").fill("not-an-email");
    await page.getByLabel("Mobile number").fill("5125550123");
    await page.getByRole("button", { name: "Email my results" }).click();
    await expect(page.getByText("Enter a valid email address.")).toBeVisible();
    await page.getByLabel("Email").fill("ok@example.com");
    await page.getByLabel("Mobile number").fill("12345");
    await page.getByRole("button", { name: "Email my results" }).click();
    await expect(page.getByText("Enter a 10-digit US mobile number.")).toBeVisible();
  });
});
