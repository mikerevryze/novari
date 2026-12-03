/**
 * Chunks, embeds and stores library documents. Re-embeds a document when its content or the
 * embedding provider changes; removes deleted docs. Shared by scripts/ingest-library.ts and
 * the in-memory database.
 */
import { eq, notInArray } from "drizzle-orm";
import type { Database } from "@/lib/catalog/query";
import type { EmbeddingProvider } from "@/lib/chat/embeddings/types";
import * as s from "@/lib/db/schema";
import { chunkDoc, chunkEmbeddingText, type LibraryDoc } from "./parse";

export async function ingestLibrary(db: Database, docs: LibraryDoc[], provider: EmbeddingProvider, opts: { all?: boolean; log?: (m: string) => void } = {}) {
  const log = opts.log ?? (() => {});
  let embedded = 0;
  for (const doc of docs) {
    const [existing] = await db.select().from(s.libraryDocs).where(eq(s.libraryDocs.slug, doc.meta.slug));
    const [sample] = existing
      ? await db.select({ m: s.libraryChunks.embeddingModel }).from(s.libraryChunks).where(eq(s.libraryChunks.docId, existing.id)).limit(1)
      : [];
    if (!opts.all && existing?.contentHash === doc.hash && sample?.m === provider.id) continue;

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
    log(`  embedded ${doc.meta.slug} (${chunks.length} chunks)`);
  }
  const removed = await db
    .delete(s.libraryDocs)
    .where(notInArray(s.libraryDocs.slug, docs.map((d) => d.meta.slug)))
    .returning({ slug: s.libraryDocs.slug });
  for (const r of removed) log(`  removed ${r.slug}`);
  return { embedded, removed: removed.length };
}
