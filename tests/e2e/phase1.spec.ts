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

  test("home has one primary (Dawn) button and the tagline", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("h1")).toHaveText("Make the next decade your best one.");
    await expect(page.locator(".bg-dawn")).toHaveCount(1);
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
