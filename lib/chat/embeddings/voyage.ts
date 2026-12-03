import type { EmbeddingProvider } from "./types";

/**
 * Voyage AI embeddings adapter (Anthropic's recommended embeddings partner).
 * Enabled with EMBEDDING_PROVIDER=voyage and VOYAGE_API_KEY. Vendor details stay in this file.
 */
export class VoyageEmbeddings implements EmbeddingProvider {
  readonly id: string;
  constructor(
    private readonly apiKey: string,
    private readonly model = process.env.VOYAGE_MODEL || "voyage-3.5",
  ) {
    this.id = `voyage:${this.model}`;
  }

  async embed(texts: string[], kind: "document" | "query"): Promise<number[][]> {
    const res = await fetch("https://api.voyageai.com/v1/embeddings", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${this.apiKey}` },
      body: JSON.stringify({ input: texts, model: this.model, input_type: kind }),
    });
    if (!res.ok) throw new Error(`Embedding request failed: ${res.status}`);
    const json = (await res.json()) as { data: { embedding: number[]; index: number }[] };
    return json.data.sort((a, b) => a.index - b.index).map((d) => d.embedding);
  }
}
