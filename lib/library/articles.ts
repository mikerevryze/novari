import "server-only";
import { cacheLife } from "next/cache";
import { loadLibrary } from "./files";

/** Library documents for /learn/[slug]. Read from disk at build time. */
export async function getArticles() {
  "use cache";
  cacheLife("max");
  return loadLibrary().map((d) => ({ ...d.meta, body: d.body }));
}

export async function getArticle(slug: string) {
  return (await getArticles()).find((a) => a.slug === slug) ?? null;
}
