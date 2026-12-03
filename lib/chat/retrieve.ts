/**
 * Library retrieval over pgvector. No server-only import so the eval script can use it.
 */
import { sql } from "drizzle-orm";
import { executeRows, type Database } from "@/lib/catalog/query";
import type { EmbeddingProvider } from "./embeddings";

export type Passage = { slug: string; title: string; heading: string; content: string; score: number };

/** Minimum cosine similarity for a passage to count as relevant. Tuned per provider. */
export function minScore(provider: EmbeddingProvider) {
  const env = Number(process.env.RETRIEVAL_MIN_SCORE);
  if (Number.isFinite(env) && env > 0) return env;
  return provider.id.startsWith("local-hash") ? 0.2 : 0.35;
}

export async function retrieve(database: Database, provider: EmbeddingProvider, query: string, k = 4): Promise<Passage[]> {
  const [q] = await provider.embed([query], "query");
  const vec = `[${q.join(",")}]`;
  const rows = executeRows<{ slug: string; title: string; heading: string; content: string; score: number }>(await database.execute(sql`
    select d.slug, d.title, c.heading, c.content, 1 - (c.embedding <=> ${vec}::vector) as score
    from library_chunks c join library_docs d on d.id = c.doc_id
    where c.embedding_model = ${provider.id}
    order by c.embedding <=> ${vec}::vector
    limit ${k}
  `));
  const min = minScore(provider);
  return rows.map((r) => ({ ...r, score: Number(r.score) })).filter((r) => r.score >= min);
}
