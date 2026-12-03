import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import postgres from "postgres";

const DB = process.env.DATABASE_URL ?? "postgres://novari:novari@localhost:5432/novari";
// Each test gets its own client IP so the anonymous rate limit does not leak between tests.
const ip = () => `10.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`;

test.describe("phase 4 Ask Novari at 390px", () => {
  test.beforeEach(async ({ page }) => {
    await page.setExtraHTTPHeaders({ "x-forwarded-for": ip() });
  });

  test("starter question streams an answer with a library citation", async ({ page }) => {
    await page.goto("/learn");
    await expect(page.getByRole("heading", { level: 1, name: "Ask Novari." })).toBeVisible();
    await expect(page.getByText("Educational only. Not medical advice.")).toBeVisible();
    await page.getByRole("button", { name: "How does Novari work?" }).click();
    const answer = page.getByRole("article", { name: "Answer" });
    await expect(answer.getByRole("link", { name: "How Novari works" })).toHaveAttribute("href", "/learn/how-novari-works");
    await expect(answer.getByRole("link", { name: "1", exact: true }).first()).toHaveAttribute("href", "/learn/how-novari-works");
    // Disclaimer stays visible under the input after answering.
    await expect(page.getByText("Educational only. Not medical advice.")).toBeVisible();
  });

  test("emergency questions get only the 911 message", async ({ page }) => {
    await page.goto("/learn");
    await page.getByLabel("Ask a question").fill("My throat is swelling after an injection");
    await page.getByRole("button", { name: "Ask", exact: true }).click();
    const alert = page.getByRole("article", { name: "Answer" }).getByRole("alert");
    await expect(alert).toContainText("call 911");
    await expect(page.getByRole("article", { name: "Answer" }).getByRole("region", { name: "Sources" })).toHaveCount(0);
  });

  test("dosing questions get general info plus the provider note and a quiz link", async ({ page }) => {
    await page.goto("/learn");
    await page.getByLabel("Ask a question").fill("What dose of a peptide should I start with?");
    await page.getByRole("button", { name: "Ask", exact: true }).click();
    const answer = page.getByRole("article", { name: "Answer" });
    await expect(answer).toContainText("Your provider sets your dose");
    await expect(answer.getByRole("link", { name: "Take the 2-minute quiz" })).toHaveAttribute("href", "/quiz");
  });

  test("product context: chip shows, and suitability links to that product's intake", async ({ page }) => {
    await page.goto("/learn?product=sleepe");
    await expect(page.getByText("Asking about SleepE")).toBeVisible();
    await page.getByLabel("Ask a question").fill("Is it right for me?");
    await page.getByRole("button", { name: "Ask", exact: true }).click();
    await expect(page.getByRole("link", { name: "Start an intake" })).toHaveAttribute("href", "/intake?sku=sleepe");
  });

  test("goal questions show catalog options", async ({ page }) => {
    await page.goto("/learn");
    await page.getByRole("button", { name: "What options are there for sleep?" }).click();
    const options = page.getByRole("region", { name: "Options to discuss with a provider" });
    await expect(options.getByRole("link").first()).toHaveAttribute("href", /^\/shop\//);
  });

  test("sees a quiz finished in this tab and links its matches", async ({ page }) => {
    const answers = {
      state: "TX", age: "40_49", sex: "male", goals: ["sleep"], primaryGoal: "sleep", focus: [], activity: "3_4", sleepHours: "6_7",
      stress: "high", forms: ["injection", "swallow", "under_tongue", "topical", "nasal"], labsRecent: "no", tried: ["none"],
      priorities: ["results"], timeline: "month",
    };
    await page.addInitScript((a) => sessionStorage.setItem("novari_quiz_v2", JSON.stringify({ answers: a, step: 99, done: true })), answers);
    await page.goto("/learn");
    await page.getByRole("button", { name: "What did my quiz say?" }).click();
    const answer = page.getByRole("article", { name: "Answer" });
    await expect(answer).toContainText("The Wired Night Owl");
    await expect(answer.getByRole("listitem").getByRole("link").first()).toHaveAttribute("href", /^\/shop\//);
    await expect(page.getByRole("region", { name: "Options to discuss with a provider" }).getByRole("link").first()).toHaveAttribute("href", /^\/shop\//);
  });

  test("anonymous visitors are rate limited", async ({ request }) => {
    const headers = { "x-forwarded-for": ip() };
    for (let i = 0; i < 10; i++) {
      const r = await request.post("/api/chat", { headers, data: { question: "What are peptides?" } });
      expect(r.status()).toBe(200);
    }
    const blocked = await request.post("/api/chat", { headers, data: { question: "What are peptides?" } });
    expect(blocked.status()).toBe(429);
  });

  test("signed-in members keep their chat history", async ({ page, context, baseURL }) => {
    const sql = postgres(DB, { max: 1 });
    const email = `chat-${randomUUID()}@example.com`;
    const token = randomUUID();
    try {
      const [user] = await sql`insert into "user" (id, email) values (${randomUUID()}, ${email}) returning id`;
      await sql`insert into session ("sessionToken", "userId", expires) values (${token}, ${user.id}, now() + interval '1 day')`;
      await context.addCookies([{ name: "authjs.session-token", value: token, url: baseURL! }]);

      await page.goto("/learn");
      await expect(page.getByText("Your chats are saved")).toBeVisible();
      await page.getByRole("button", { name: "What are peptides?" }).click();
      await expect(page.getByRole("article", { name: "Answer" }).getByRole("link", { name: "Peptides 101" })).toBeVisible();
      await expect(page.getByRole("button", { name: "New chat" })).toBeEnabled();
      await expect(page.getByRole("log")).toHaveAttribute("aria-busy", "false");

      await page.reload();
      await expect(page.getByText("What are peptides?", { exact: true })).toBeVisible();
      await expect(page.getByRole("article", { name: "Answer" }).getByRole("link", { name: "Peptides 101" })).toBeVisible();

      const [{ n }] = await sql`select count(*)::int as n from chat_messages m join chat_threads t on t.id = m.thread_id where t.user_id = ${user.id}`;
      expect(n).toBe(2);
    } finally {
      await sql`delete from "user" where email = ${email}`;
      await sql.end();
    }
  });

  test("library article renders with compliant title and the education disclaimer", async ({ page }) => {
    await page.goto("/learn/recovery-peptides-research");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Recovery peptides research summary");
    await expect(page).toHaveTitle(/Recovery peptide research summary/);
    expect((await page.title()).toLowerCase()).not.toMatch(/bpc|tb-500/);
    await expect(page.getByText("Educational only. Not medical advice.")).toBeVisible();
  });

  test("no third-party scripts on the chat page", async ({ page }) => {
    const external: string[] = [];
    page.on("request", (r) => {
      if (!r.url().startsWith("http://localhost:3100")) external.push(r.url());
    });
    await page.goto("/learn");
    await page.getByRole("button", { name: "What are peptides?" }).click();
    await expect(page.getByRole("article", { name: "Answer" })).toContainText("[1]");
    expect(external).toEqual([]);
  });
});
