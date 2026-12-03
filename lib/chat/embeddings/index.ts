import { LocalHashEmbeddings } from "./local";
import type { EmbeddingProvider } from "./types";
import { VoyageEmbeddings } from "./voyage";

export type { EmbeddingProvider } from "./types";

/** Picks the embedding provider from EMBEDDING_PROVIDER ("local" by default). */
export function getEmbeddingProvider(): EmbeddingProvider {
  const kind = process.env.EMBEDDING_PROVIDER || "local";
  if (kind === "voyage") {
    const key = process.env.VOYAGE_API_KEY;
    if (!key) throw new Error("EMBEDDING_PROVIDER=voyage needs VOYAGE_API_KEY");
    return new VoyageEmbeddings(key);
  }
  if (kind !== "local") throw new Error(`Unknown EMBEDDING_PROVIDER: ${kind}`);
  return new LocalHashEmbeddings();
}
