import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { FORBIDDEN_PUBLIC_KEYS } from "@/lib/catalog/public";

const root = path.resolve(__dirname, "../..");

function walk(dir: string, exts: string[]): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const p = path.join(dir, name);
    return statSync(p).isDirectory() ? walk(p, exts) : exts.some((e) => p.endsWith(e)) ? [p] : [];
  });
}

const hits = (files: string[], needles: string[]) =>
  files.flatMap((f) => {
    const text = readFileSync(f, "utf8");
    return needles.filter((n) => text.includes(n)).map((n) => `${path.relative(root, f)}: ${n}`);
  });

describe("supplier cost never reaches the client", () => {
  it("no page, component or client-facing lib references cost fields", () => {
    const files = [
      ...walk(path.join(root, "app"), [".ts", ".tsx"]),
      ...walk(path.join(root, "components"), [".ts", ".tsx"]),
      path.join(root, "lib/catalog/repo.ts"),
      path.join(root, "lib/catalog/query.ts"),
      ...walk(path.join(root, "lib/chat"), [".ts", ".tsx"]),
      path.join(root, "lib/catalog/public.ts"),
    ].filter((f) => !f.endsWith("public.ts"));
    expect(hits(files, FORBIDDEN_PUBLIC_KEYS)).toEqual([]);
  });

  it("the committed seed file has no cost fields", () => {
    expect(hits([path.join(root, "data/catalog.seed.json")], FORBIDDEN_PUBLIC_KEYS)).toEqual([]);
  });

  const built = existsSync(path.join(root, ".next/static"));
  it.skipIf(!built)("no client bundle or prerendered page/RSC payload contains cost fields (run after `npm run build`)", () => {
    const files = [
      ...walk(path.join(root, ".next/static"), [".js"]),
      ...walk(path.join(root, ".next/server/app"), [".html", ".rsc", ".body", ".json", ".segment.rsc"]),
    ];
    expect(files.length).toBeGreaterThan(0);
    expect(hits(files, FORBIDDEN_PUBLIC_KEYS)).toEqual([]);
  });
});
