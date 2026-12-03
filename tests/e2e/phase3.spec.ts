import { expect, test, type Page } from "@playwright/test";
import postgres from "postgres";

const DB = process.env.DATABASE_URL ?? "postgres://novari:novari@localhost:5432/novari";

async function answerAll(page: Page, opts: { goal?: string; second?: string; form?: string } = {}) {
  await page.goto("/quiz?retake=1");
  await page.getByRole("button", { name: "Start the quiz" }).click();
  await expect(page.getByText("01 / 09")).toBeVisible();
  await page.getByLabel("State").selectOption("TX");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("02 / 09")).toBeVisible();
  // Wait for each screen's counter: answers auto-advance after a short delay.
  const pick = async (n: number, name: string | RegExp, exact = false) => {
    await expect(page.getByText(`${String(n).padStart(2, "0")} / 09`)).toBeVisible();
    await page.getByRole("radio", { name, exact }).click();
  };
  await pick(2, "40 to 49");
  await pick(3, "Male", true);
  await pick(4, new RegExp(`^${opts.goal ?? "Recovery"}`));
  await pick(5, new RegExp(`^${opts.second ?? "Sleep"}`));
  await pick(6, "3 to 4 days a week");
  await pick(7, new RegExp(`^${opts.form ?? "Any form works"}`));
  await pick(8, "No", true);
  await expect(page.getByText("09 / 09")).toBeVisible();
  await page.getByRole("checkbox", { name: "Peptides" }).click();
  await page.getByRole("button", { name: "See my results" }).click();
}

test.describe("phase 3 quiz at 390px", () => {
  test("back button returns to the previous question and keeps answers", async ({ page }) => {
    await page.goto("/quiz?retake=1");
    await page.getByRole("button", { name: "Start the quiz" }).click();
    await page.getByLabel("State").selectOption("CA");
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("radio", { name: "30 to 39" }).click();
    await expect(page.getByText("03 / 09")).toBeVisible();
    await page.getByRole("button", { name: "Back" }).click();
    await expect(page.getByText("02 / 09")).toBeVisible();
    await expect(page.getByRole("radio", { name: "30 to 39" })).toHaveAttribute("aria-checked", "true");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });

  test("skip email and see 3 results worth discussing", async ({ page }) => {
    await answerAll(page);
    await expect(page.getByRole("heading", { name: /matches are ready/ })).toBeVisible();
    await page.getByRole("button", { name: "Skip and see my results" }).click();
    await expect(page).toHaveURL(/\/quiz\/results$/);
    await expect(page.getByRole("heading", { name: "Worth discussing with a provider" })).toBeVisible();
    await expect(page.locator("ol > li")).toHaveCount(3);
    await expect(page.getByText("Start with a baseline")).toBeVisible();
    await expect(page.getByText(/recommend/i)).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Keep these results." })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });

  test("no injections means no injectable results", async ({ page }) => {
    await answerAll(page, { form: "No injections" });
    await page.getByRole("button", { name: "Skip and see my results" }).click();
    await expect(page.locator("ol > li")).not.toHaveCount(0);
    await expect(page.locator("ol > li", { hasText: /as an injection/ })).toHaveCount(0);
  });

  test("saving by email stores goal tags and results only, then sends a magic link", async ({ page }) => {
    const email = `e2e+${Date.now()}@example.com`;
    await answerAll(page);
    await page.getByLabel("Email").fill(email);
    await page.getByRole("button", { name: "Email my results" }).click();
    await expect(page).toHaveURL(/\/quiz\/results\?sent=1/);
    await expect(page.getByRole("status")).toContainText(`Check your inbox at ${email}`);

    const sql = postgres(DB, { max: 1 });
    try {
      const [user] = await sql`select id, state, marketing_opt_in from "user" where email = ${email}`;
      expect(user.state).toBe("TX");
      expect(user.marketing_opt_in).toBe(false);
      const rows = await sql`select * from quiz_results where user_id = ${user.id}`;
      expect(rows).toHaveLength(1);
      expect(rows[0].goal_tags).toEqual(["recovery", "sleep"]);
      expect(rows[0].results).toHaveLength(3);
      expect(Object.keys(rows[0]).sort()).toEqual(
        ["baseline_lab", "created_at", "goal_tags", "id", "results", "state", "studio", "user_id", "utm"].sort(),
      );
      const tokens = await sql`select count(*)::int as n from "verificationToken" where identifier = ${email}`;
      expect(tokens[0].n).toBe(1);
    } finally {
      await sql.end();
    }
  });

  test("bad email shows an inline error", async ({ page }) => {
    await answerAll(page);
    await page.getByLabel("Email").fill("not-an-email");
    await page.getByRole("button", { name: "Email my results" }).click();
    await expect(page.getByText("Enter a valid email address.")).toBeVisible();
  });
});
