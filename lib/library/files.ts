import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { parseDoc, type LibraryDoc } from "./parse";

/** Reads and parses every markdown file in content/library, sorted by slug. */
export function loadLibrary(): LibraryDoc[] {
  // Paths stay statically scoped to content/library so the build only traces that folder.
  const docs = readdirSync(path.join(process.cwd(), "content", "library"))
    .filter((f) => f.endsWith(".md"))
    .map((f) => parseDoc(readFileSync(path.join(process.cwd(), "content", "library", f), "utf8"), f));
  const slugs = new Set<string>();
  for (const d of docs) {
    if (slugs.has(d.meta.slug)) throw new Error(`Duplicate library slug: ${d.meta.slug}`);
    slugs.add(d.meta.slug);
  }
  return docs.sort((a, b) => a.meta.slug.localeCompare(b.meta.slug));
}
