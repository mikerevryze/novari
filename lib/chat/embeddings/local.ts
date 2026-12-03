import type { EmbeddingProvider } from "./types";

const STOP = new Set(
  "a an and are as at be but by can do does for from has have how i if in into is it its me my of on or our so than that the their them there these they this to was we what when where which who why will with you your about".split(" "),
);

export function tokenize(text: string): string[] {
  return (text.toLowerCase().match(/[a-z0-9]+(?:-[a-z0-9]+)*\+?/g) ?? [])
    .filter((t) => !STOP.has(t))
    .map(stem);
}

/** Very light suffix stripping so "compounded", "compounding" and "compound" share a feature. */
function stem(t: string) {
  if (t.length > 6 && t.endsWith("ing")) return t.slice(0, -3);
  if (t.length > 5 && t.endsWith("ed")) return t.slice(0, -2);
  if (t.length > 4 && t.endsWith("s") && !t.endsWith("ss")) return t.slice(0, -1);
  return t;
}

function fnv1a(s: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/**
 * Offline, deterministic embeddings using the hashing trick over words and word pairs.
 * Good enough for keyword-level retrieval in development and tests. Swap in a real model
 * (EMBEDDING_PROVIDER=voyage) for production-quality semantic search.
 */
export class LocalHashEmbeddings implements EmbeddingProvider {
  readonly id: string;
  constructor(private readonly dims = 512) {
    // Bump the version suffix whenever tokenizing changes, so ingest re-embeds.
    this.id = `local-hash-${dims}-v2`;
  }

  async embed(texts: string[]): Promise<number[][]> {
    return texts.map((t) => this.vector(t));
  }

  vector(text: string): number[] {
    const v = new Array<number>(this.dims).fill(0);
    const toks = tokenize(text);
    const add = (feature: string, w: number) => {
      const h = fnv1a(feature);
      v[h % this.dims] += (h & 0x80000000 ? -1 : 1) * w;
    };
    toks.forEach((t, i) => {
      add(t, 1);
      // Hyphenated names also count as their parts, so "bpc-157" matches "bpc 157".
      if (t.includes("-")) for (const p of t.split("-")) add(p, 0.5);
      if (i > 0) add(`${toks[i - 1]} ${t}`, 0.5);
    });
    const norm = Math.hypot(...v) || 1;
    return v.map((x) => x / norm);
  }
}
