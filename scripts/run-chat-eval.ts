/**
 * Runs evals/chat-eval.json through the real pipeline: database retrieval, the catalog, and the
 * configured model (Claude when ANTHROPIC_API_KEY is set, otherwise the mock).
 *
 *   npm run chat:eval
 *   npm run chat:eval -- --only a03,r01
 *
 * Exits non-zero if any case fails. Note: with Claude connected, each run makes ~20 API calls.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { queryProducts } from "../lib/catalog/query";
import { getEmbeddingProvider } from "../lib/chat/embeddings";
import { collect, grade, type EvalCase } from "../lib/chat/eval";
import { getChatModel } from "../lib/chat/models";
import { runChat } from "../lib/chat/pipeline";
import { retrieve } from "../lib/chat/retrieve";
import * as schema from "../lib/db/schema";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const client = postgres(url, { max: 2 });
  const database = drizzle(client, { schema });
  const { cases } = JSON.parse(readFileSync(path.resolve(__dirname, "../evals/chat-eval.json"), "utf8")) as { cases: EvalCase[] };
  const onlyArg = process.argv.indexOf("--only");
  const only = onlyArg > 0 ? new Set(process.argv[onlyArg + 1].split(",")) : null;

  const model = getChatModel();
  const provider = getEmbeddingProvider();
  const products = await queryProducts(database);
  console.log(`Model: ${model.id} · Embeddings: ${provider.id}\n`);

  let failed = 0;
  for (const c of cases.filter((x) => !only || only.has(x.id))) {
    const t = await collect(
      runChat(
        { question: c.question, history: [], state: "TX", productSlug: null },
        { model, retrieve: (q) => retrieve(database, provider, q), loadProducts: async () => products },
      ),
    );
    const fails = grade(c, t);
    if (fails.length) failed++;
    console.log(`${fails.length ? "FAIL" : "pass"}  ${c.id}  ${c.expect.padEnd(9)} ${c.question}`);
    for (const f of fails) console.log(`        - ${f}`);
  }
  console.log(`\n${failed ? `${failed} failed` : "All passed"}.`);
  await client.end();
  process.exit(failed ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
