import { describe, expect, it } from "vitest";
import { buildIntakeUrl, LinkOutIntakeProvider, parseUtmCookie, sanitizeStudioCode } from "@/lib/intake";
import { formatPrice, isAvailableIn } from "@/lib/states";

describe("buildIntakeUrl", () => {
  it("adds sku, variant, state, studio and UTM params", () => {
    const url = new URL(
      buildIntakeUrl("https://intake.example.com/start?partner=novari", {
        sku: "bpc-157-injection",
        variant: "5-ml-3mg-ml",
        state: "TX",
        studio: "sweat-lab",
        utm: { utm_source: "studio", utm_medium: "qr", utm_campaign: "sweat-lab" },
      }),
    );
    expect(url.searchParams.get("partner")).toBe("novari");
    expect(url.searchParams.get("sku")).toBe("bpc-157-injection");
    expect(url.searchParams.get("variant")).toBe("5-ml-3mg-ml");
    expect(url.searchParams.get("state")).toBe("TX");
    expect(url.searchParams.get("studio")).toBe("sweat-lab");
    expect(url.searchParams.get("utm_medium")).toBe("qr");
  });

  it("leaves out empty values", () => {
    const url = new URL(buildIntakeUrl("https://intake.example.com/start", { sku: "x", studio: null }));
    expect([...url.searchParams.keys()]).toEqual(["sku"]);
  });

  it("refuses an unconfigured base URL", () => {
    expect(() => buildIntakeUrl("[PLACEHOLDER]", { sku: "x" })).toThrow();
    expect(() => new LinkOutIntakeProvider("").startUrl({ sku: "x" })).toThrow();
  });
});

describe("attribution helpers", () => {
  it("sanitizes studio codes", () => {
    expect(sanitizeStudioCode("Sweat-Lab_01")).toBe("sweat-lab_01");
    expect(sanitizeStudioCode("<script>")).toBeNull();
    expect(sanitizeStudioCode("a".repeat(41))).toBeNull();
  });

  it("parses the UTM cookie defensively", () => {
    expect(parseUtmCookie('{"utm_source":"ig","evil":"x"}')).toEqual({ utm_source: "ig" });
    expect(parseUtmCookie("not json")).toEqual({});
  });
});

describe("state gating and prices", () => {
  it("blocks restricted states only", () => {
    expect(isAvailableIn(["OH", "KY"], "KY")).toBe(false);
    expect(isAvailableIn(["OH", "KY"], "TX")).toBe(true);
  });

  it("formats prices and shows [PRICE] when missing", () => {
    expect(formatPrice(24900)).toBe("$249");
    expect(formatPrice(28150)).toBe("$281.50");
    expect(formatPrice(null)).toBe("[PRICE]");
  });
});
