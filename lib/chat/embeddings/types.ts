/**
 * Embedding providers are swappable. Each has a stable `id` that is stored with every chunk,
 * so switching providers only requires re-running `npm run library:ingest`.
 */
export interface EmbeddingProvider {
  /** Stored on each chunk, for example "local-hash-512" or "voyage:voyage-3.5". */
  readonly id: string;
  embed(texts: string[], kind: "document" | "query"): Promise<number[][]>;
}
