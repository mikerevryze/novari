import { expect, test } from "@playwright/test";

const routes = ["/", "/shop", "/labs", "/quiz", "/learn", "/legal/terms", "/legal/privacy", "/legal/telehealth-consent"];

test.describe("phase 1 at 390px", () => {
  for (const route of routes) {
    test(`${route} renders without horizontal scroll`, async ({ page }) => {
      const res = await page.goto(route);
      expect(res?.status()).toBe(200);
      await expect(page.locator("h1")).toBeVisible();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }

  test("home has the tagline and one primary (Dawn) button per screen: the hero and each goal panel", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("h1")).toHaveText("Make the next decade your best one.");
    await expect(page.locator('section[aria-labelledby="hero-heading"] a.bg-dawn')).toHaveCount(1);
    for (const goal of ["recovery", "sleep", "energy", "longevity"]) {
      const panel = page.locator(`section[aria-labelledby="goal-${goal}"]`);
      await expect(panel.locator("a.bg-dawn")).toHaveCount(1);
      await expect(panel.getByRole("link", { name: "Get started" })).toHaveAttribute("href", `/shop?goal=${goal}`);
      await expect(panel.getByRole("link", { name: "Is this right for me?" })).toHaveAttribute("href", "/quiz");
      // The carousel shows real catalog options and links into the shop.
      const cards = panel.getByRole("region", { name: /^Ways to take it/ }).getByRole("listitem");
      expect(await cards.count()).toBeGreaterThan(0);
      await expect(cards.first().getByRole("link")).toHaveAttribute("href", /^\/shop\/[a-z-]+$/);
    }
  });

  test("hero bento links to the quiz, the catalog and each goal", async ({ page }) => {
    await page.goto("/");
    const hero = page.locator('section[aria-labelledby="hero-heading"]');
    await expect(hero.getByRole("link", { name: /What's your Novari type/ })).toHaveAttribute("href", "/quiz");
    await expect(hero.getByRole("link", { name: /Browse every option/ })).toHaveAttribute("href", "/shop");
    for (const g of ["Recovery", "Sleep", "Energy", "Longevity"])
      await expect(hero.getByRole("navigation", { name: "Shop by goal" }).getByRole("link", { name: g })).toHaveAttribute("href", `/shop?goal=${g.toLowerCase()}`);
  });

  test("header takes the color of the section under it, and the quiz CTA sticks after the hero", async ({ page }) => {
    await page.goto("/");
    const header = page.locator("header");
    await expect(header).toHaveAttribute("data-theme", "cream");
    await expect(page.getByRole("link", { name: "Take the 2-minute quiz" })).toHaveCount(1);
    await page.locator('section[aria-labelledby="goal-sleep"]').evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 20));
    await expect(header).toHaveAttribute("data-theme", "dark");
    // Sticky mobile CTA appears once the hero is gone.
    await expect(page.getByRole("link", { name: "Take the 2-minute quiz" })).toHaveCount(2);
  });

  test("footer keeps the disclaimers and hides support details that are not configured", async ({ page }) => {
    await page.goto("/");
    const footer = page.locator("footer");
    await expect(footer).toContainText("Novari is not a medical provider.");
    await expect(footer).toContainText("Compounded medications are not FDA approved.");
    await expect(footer).not.toContainText("[PLACEHOLDER]");
  });

  test("mobile menu opens and links work", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Menu" }).click();
    await page.getByRole("navigation", { name: "Mobile" }).getByRole("link", { name: "Shop" }).click();
    await expect(page).toHaveURL(/\/shop$/);
  });

  test("FAQ items expand", async ({ page }) => {
    await page.goto("/");
    await page.getByText("Do I need a prescription?").click();
    await expect(page.getByText(/Every product requires a prescription/)).toBeVisible();
  });
});
