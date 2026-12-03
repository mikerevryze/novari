import { expect, test } from "@playwright/test";

const noHorizontalScroll = async (page: import("@playwright/test").Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);

test.describe("phase 2 catalog at 390px", () => {
  test("first visit to /shop asks for state, then shows availability", async ({ page }) => {
    await page.goto("/shop");
    await expect(page.getByText("Where do you live?")).toBeVisible();
    await page.getByLabel("Where do you live?").selectOption("KY");
    await expect(page.getByText("Where do you live?")).toBeHidden();
    await expect(page.getByText("Not available in Kentucky").first()).toBeVisible();
    await noHorizontalScroll(page);
  });

  test("goal filter from the home tiles", async ({ page }) => {
    await page.goto("/shop?goal=sleep");
    await expect(page.getByText(/options for sleep/)).toBeVisible();
  });

  test("restricted product shows disabled Start in KY", async ({ page, context }) => {
    await context.addCookies([{ name: "novari_state", value: "KY", url: "http://localhost:3100" }]);
    await page.goto("/shop/recovery/bpc-157-injection");
    await expect(page.locator("h1")).toHaveText("BPC-157 injection");
    await expect(page.getByRole("button", { name: "Not available in Kentucky" })).toBeDisabled();
    await expect(page.getByText(/Requires a prescription from a licensed provider/).first()).toBeVisible();
    await expect(page.getByText(/not FDA approved/).first()).toBeVisible();
    await noHorizontalScroll(page);
  });

  test("product <title> has no compound name", async ({ page }) => {
    await page.goto("/shop/weight/semaglutide-injectable");
    expect((await page.title()).toLowerCase()).not.toContain("semaglutide");
    await expect(page.getByText("1 required lab panel")).toBeVisible();
  });

  test("Start hands off with sku, variant, state, studio and UTM", async ({ page, context, request }) => {
    // QR entry sets the studio + UTM cookies and lands on home.
    const qr = await page.goto("/s/Sweat-Lab");
    expect(new URL(qr!.url()).pathname).toBe("/");
    const cookies = await context.cookies();
    expect(cookies.find((c) => c.name === "novari_studio")?.value).toBe("sweat-lab");

    await context.addCookies([{ name: "novari_state", value: "TX", url: "http://localhost:3100" }]);
    await page.goto("/shop/sexual-health/sildenafil");
    await page.getByLabel(/12 count/).check();
    const start = page.getByRole("link", { name: /Start with a provider/ });
    await expect(start).toHaveClass(/bg-dawn/);
    const href = await start.getAttribute("href");

    const res = await page.request.get(href!, { maxRedirects: 0 });
    expect(res.status()).toBe(303);
    const to = new URL(res.headers()["location"]);
    expect(to.origin).toBe("https://intake.example.com");
    expect(to.searchParams.get("sku")).toBe("sildenafil");
    expect(to.searchParams.get("variant")).toBe("12-count");
    expect(to.searchParams.get("state")).toBe("TX");
    expect(to.searchParams.get("studio")).toBe("sweat-lab");
    expect(to.searchParams.get("utm_medium")).toBe("qr");
    void request;
  });

  test("server refuses Start for a restricted state", async ({ context, page }) => {
    await context.addCookies([{ name: "novari_state", value: "OH", url: "http://localhost:3100" }]);
    const res = await page.request.get("/intake?sku=bpc-157-injection", { maxRedirects: 0 });
    expect(res.headers()["location"]).toContain("/shop/recovery/bpc-157-injection?unavailable=1");
  });

  test("labs list, featured kits, detail page and disclaimer", async ({ page }) => {
    await page.goto("/labs");
    await expect(page.getByRole("heading", { name: /At-home kits/ })).toBeVisible();
    await expect(page.getByText("Show 37 more kits")).toBeVisible();
    await noHorizontalScroll(page);
    await page.getByRole("link", { name: /GLP-1 Panel/ }).click();
    await expect(page).toHaveURL(/\/labs\/glp-1-panel$/);
    // The previous page can stay mounted (hidden) after client navigation, so scope to the article.
    await expect(page.getByRole("article").getByText(/not intended to diagnose/)).toBeVisible();
    expect((await page.title()).toLowerCase()).not.toContain("glp-1");
    await noHorizontalScroll(page);
  });

  test("no cost fields in page HTML or RSC payloads", async ({ page }) => {
    for (const url of ["/shop", "/shop/weight/semaglutide-injectable", "/labs", "/labs/glp-1-panel"]) {
      const html = await (await page.request.get(url)).text();
      const rsc = await (await page.request.get(url, { headers: { RSC: "1" } })).text();
      for (const body of [html, rsc]) {
        expect(body).not.toContain("supplierCost");
        expect(body).not.toContain("supplier_cost");
      }
    }
  });
});
