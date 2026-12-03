import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { executeRows } from "@/lib/catalog/query";

describe("wireframe database", () => {
  it("bundled migrations match drizzle/", () => {
    expect(() => execFileSync("node", ["scripts/bundle-migrations.mjs", "--check"], { stdio: "pipe" })).not.toThrow();
  });
  it("reads execute() rows from either driver", () => {
    expect(executeRows([{ a: 1 }])).toEqual([{ a: 1 }]);
    expect(executeRows({ rows: [{ a: 2 }] })).toEqual([{ a: 2 }]);
  });
});
