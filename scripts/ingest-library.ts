/**
 * Chunks, embeds and stores every document in content/library.
 * Re-embeds a document when its content or the embedding provider changes; removes deleted docs.
 *
 *   npm run library:ingest            # changed docs only
 *   npm run library:ingest -- --all   # re-embed everything
 */
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { getEmbeddingProvider } from "../lib/chat/embeddings";
import { loadLibrary } from "../lib/library/files";
import { ingestLibrary } from "../lib/library/ingest";
import * as s from "../lib/db/schema";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const all = process.argv.includes("--all");
  const provider = getEmbeddingProvider();
  const docs = loadLibrary();
  const client = postgres(url, { max: 1 });
  const db = drizzle(client, { schema: s });

  const { embedded, removed } = await ingestLibrary(db, docs, provider, { all, log: console.log });

  console.log(`Library: ${docs.length} docs, ${embedded} embedded, ${removed} removed (provider ${provider.id}).`);
  await client.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
