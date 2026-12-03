/**
 * Library documents: markdown files in content/library with a small frontmatter block.
 * Shared by the ingest script, the /learn/[slug] articles and tests, so no server-only imports.
 */
import { createHash } from "node:crypto";

export type LibraryMeta = {
  title: string;
  slug: string;
  summary: string;
  metaTitle: string;
  metaDescription: string;
  status: "placeholder" | "reviewed";
};

export type LibraryDoc = { meta: LibraryMeta; body: string; hash: string };
export type LibraryChunk = { ordinal: number; heading: string; content: string };

const REQUIRED: (keyof LibraryMeta)[] = ["title", "slug", "summary", "metaTitle", "metaDescription", "status"];

export function parseDoc(raw: string, file = "document"): LibraryDoc {
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) throw new Error(`${file}: missing frontmatter`);
  const meta: Record<string, string> = {};
  for (const line of m[1].split("\n")) {
    const kv = line.match(/^(\w+):\s*(.*)$/);
    if (kv) meta[kv[1]] = kv[2].trim();
  }
  for (const k of REQUIRED) if (!meta[k]) throw new Error(`${file}: frontmatter is missing "${k}"`);
  if (meta.status !== "placeholder" && meta.status !== "reviewed") throw new Error(`${file}: status must be placeholder or reviewed`);
  if (!/^[a-z0-9-]+$/.test(meta.slug)) throw new Error(`${file}: slug must be lowercase letters, numbers and dashes`);
  const body = m[2].trim();
  return { meta: meta as LibraryMeta, body, hash: createHash("sha256").update(raw).digest("hex").slice(0, 16) };
}

const MAX_CHUNK = 900;

/**
 * Splits a document into retrieval chunks: one per "##" section, with long sections split on
 * paragraph boundaries. Each chunk keeps its heading so citations and answers have context.
 */
export function chunkDoc(doc: LibraryDoc): LibraryChunk[] {
  const sections: { heading: string; text: string }[] = [];
  let heading = doc.meta.title;
  let buf: string[] = [];
  const flush = () => {
    const text = buf.join("\n").trim();
    if (text) sections.push({ heading, text });
    buf = [];
  };
  for (const line of doc.body.split("\n")) {
    if (/^#\s/.test(line)) continue;
    const h = line.match(/^##+\s+(.*)$/);
    if (h) {
      flush();
      heading = h[1].trim();
    } else buf.push(line);
  }
  flush();

  // A short overview chunk (title + summary) gives every document a strong match on its topic.
  const chunks: LibraryChunk[] = [{ ordinal: 0, heading: "Overview", content: doc.meta.summary }];
  for (const s of sections) {
    let cur = "";
    for (const para of s.text.split(/\n{2,}/)) {
      if (cur && cur.length + para.length > MAX_CHUNK) {
        chunks.push({ ordinal: chunks.length, heading: s.heading, content: cur.trim() });
        cur = "";
      }
      cur += `${para}\n\n`;
    }
    if (cur.trim()) chunks.push({ ordinal: chunks.length, heading: s.heading, content: cur.trim() });
  }
  return chunks;
}

/** Text that gets embedded for a chunk: title and heading add context to short sections. */
export const chunkEmbeddingText = (doc: LibraryMeta, c: LibraryChunk) => `${doc.title}. ${c.heading}. ${c.content}`;
