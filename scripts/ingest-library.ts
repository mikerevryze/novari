/**
 * Chunks, embeds and stores every document in content/library.
 * Re-embeds a document when its content or the embedding provider changes; removes deleted docs.
 *
 *   npm run library:ingest            # changed docs only
 *   npm run library:ingest -- --all   # re-embed everything
 */
import { eq, notInArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { getEmbeddingProvider } from "../lib/chat/embeddings";
import { loadLibrary } from "../lib/library/files";
import { chunkDoc, chunkEmbeddingText } from "../lib/library/parse";
import * as s from "../lib/db/schema";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const all = process.argv.includes("--all");
  const provider = getEmbeddingProvider();
  const docs = loadLibrary();
  const client = postgres(url, { max: 1 });
  const db = drizzle(client, { schema: s });

  let embedded = 0;
  for (const doc of docs) {
    const [existing] = await db.select().from(s.libraryDocs).where(eq(s.libraryDocs.slug, doc.meta.slug));
    const [sample] = existing
      ? await db.select({ m: s.libraryChunks.embeddingModel }).from(s.libraryChunks).where(eq(s.libraryChunks.docId, existing.id)).limit(1)
      : [];
    if (!all && existing?.contentHash === doc.hash && sample?.m === provider.id) continue;

    const chunks = chunkDoc(doc);
    const vectors = await provider.embed(chunks.map((c) => chunkEmbeddingText(doc.meta, c)), "document");
    await db.transaction(async (tx) => {
      const values = { slug: doc.meta.slug, title: doc.meta.title, summary: doc.meta.summary, contentHash: doc.hash, updatedAt: new Date() };
      const [row] = await tx
        .insert(s.libraryDocs)
        .values(values)
        .onConflictDoUpdate({ target: s.libraryDocs.slug, set: values })
        .returning({ id: s.libraryDocs.id });
      await tx.delete(s.libraryChunks).where(eq(s.libraryChunks.docId, row.id));
      await tx.insert(s.libraryChunks).values(
        chunks.map((c, i) => ({ docId: row.id, ordinal: c.ordinal, heading: c.heading, content: c.content, embeddingModel: provider.id, embedding: vectors[i] })),
      );
    });
    embedded++;
    console.log(`  embedded ${doc.meta.slug} (${chunks.length} chunks)`);
  }

  const removed = await db
    .delete(s.libraryDocs)
    .where(notInArray(s.libraryDocs.slug, docs.map((d) => d.meta.slug)))
    .returning({ slug: s.libraryDocs.slug });
  for (const r of removed) console.log(`  removed ${r.slug}`);

  console.log(`Library: ${docs.length} docs, ${embedded} embedded, ${removed.length} removed (provider ${provider.id}).`);
  await client.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
