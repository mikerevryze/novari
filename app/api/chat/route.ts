import { z } from "zod";
import { auth } from "@/auth";
import { getProducts } from "@/lib/catalog/repo";
import { getEmbeddingProvider } from "@/lib/chat/embeddings";
import { ensureThread, saveTurn, threadTurns } from "@/lib/chat/history";
import { getChatModel } from "@/lib/chat/models";
import { runChat, type ChatEvent, type Citation } from "@/lib/chat/pipeline";
import { quizFromAnswers, savedQuiz } from "@/lib/chat/quiz-context";
import { clientKey, takeAnonymousToken } from "@/lib/chat/rate-limit";
import { retrieve } from "@/lib/chat/retrieve";
import { db } from "@/lib/db";
import { isStateCode } from "@/lib/states";

const bodySchema = z.object({
  question: z.string().trim().min(1).max(1000),
  history: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(4000) }))
    .max(20)
    .default([]),
  threadId: z.string().max(64).nullish(),
  productSlug: z.string().max(100).nullish(),
  state: z.string().nullish(),
  /** A finished quiz from this tab (visitors). Validated and recomputed on the server, never stored. */
  quizAnswers: z.unknown().optional(),
});

/**
 * POST /api/chat streams newline-delimited JSON events (see ChatEvent in lib/chat/pipeline.ts).
 * Anonymous visitors are rate limited and nothing is stored. Signed-in members get saved history.
 */
export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid request" }, { status: 400 });
  const body = parsed.data;

  const session = await auth();
  const userId = session?.user?.id ?? null;

  if (!userId) {
    const rl = await takeAnonymousToken(clientKey(request.headers));
    if (!rl.allowed) {
      return Response.json(
        { error: `You've reached the limit of ${rl.limit} questions an hour. Sign in to keep going.` },
        { status: 429 },
      );
    }
  }

  let threadId: string | null = null;
  let history = body.history;
  if (userId) {
    threadId = await ensureThread(userId, body.threadId ?? null, body.question);
    history = (await threadTurns(threadId)).map(({ role, content }) => ({ role, content }));
    await saveTurn(threadId, "user", body.question);
  }

  // The quiz just taken in this tab wins; otherwise a member's latest saved result.
  const quiz =
    (body.quizAnswers ? quizFromAnswers(body.quizAnswers, await getProducts()) : null) ?? (userId ? await savedQuiz(db(), userId) : null);

  const model = getChatModel();
  const provider = getEmbeddingProvider();
  const events = runChat(
    {
      question: body.question,
      history,
      state: isStateCode(body.state) ? body.state : null,
      productSlug: body.productSlug ?? null,
      quiz,
    },
    { model, retrieve: (q) => retrieve(db(), provider, q), loadProducts: getProducts },
  );

  const encoder = new TextEncoder();
  let closed = false;
  const stream = new ReadableStream({
    cancel() {
      // The visitor left or started a new chat. Stop generating.
      closed = true;
    },
    async start(controller) {
      const send = (e: ChatEvent) => {
        if (!closed) controller.enqueue(encoder.encode(`${JSON.stringify(e)}\n`));
      };
      let answer = "";
      let citations: Citation[] = [];
      send({ type: "meta", threadId, model: model.id });
      try {
        for await (const e of events) {
          if (closed) break;
          if (e.type === "text") answer += e.text;
          if (e.type === "citations") citations = e.items;
          if (e.type === "notice") answer += `${answer ? "\n\n" : ""}${e.notice.text}`;
          // Save before "done" so a member who reloads right away sees the full exchange.
          if (e.type === "done" && threadId && answer) await saveTurn(threadId, "assistant", answer, citations);
          send(e);
        }
      } catch (err) {
        console.error("chat failed", err);
        send({ type: "error", message: "Something went wrong. Please try again." });
      }
      if (!closed) controller.close();
    },
  });

  return new Response(stream, {
    headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store" },
  });
}
