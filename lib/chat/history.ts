import "server-only";
import { and, asc, desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { chatMessages, chatThreads } from "@/lib/db/schema";
import type { ChatTurn } from "./model";
import type { Citation } from "./pipeline";

export type StoredMessage = ChatTurn & { citations: Citation[] };

/** Returns the thread if it belongs to the user, otherwise creates a new one. */
export async function ensureThread(userId: string, threadId: string | null, firstQuestion: string) {
  if (threadId) {
    const [t] = await db()
      .select({ id: chatThreads.id })
      .from(chatThreads)
      .where(and(eq(chatThreads.id, threadId), eq(chatThreads.userId, userId)));
    if (t) return t.id;
  }
  const [t] = await db()
    .insert(chatThreads)
    .values({ userId, title: firstQuestion.slice(0, 80) })
    .returning({ id: chatThreads.id });
  return t.id;
}

export async function threadTurns(threadId: string): Promise<StoredMessage[]> {
  const rows = await db()
    .select({ role: chatMessages.role, content: chatMessages.content, citations: chatMessages.citations })
    .from(chatMessages)
    .where(eq(chatMessages.threadId, threadId))
    .orderBy(asc(chatMessages.id));
  return rows.map((r) => ({ role: r.role, content: r.content, citations: (r.citations ?? []).map((c) => ({ ...c, href: `/learn/${c.slug}` })) }));
}

export async function saveTurn(threadId: string, role: "user" | "assistant", content: string, citations: Citation[] = []) {
  await db()
    .insert(chatMessages)
    .values({ threadId, role, content, citations: citations.map(({ slug, title, markers }) => ({ slug, title, markers })) });
  await db().update(chatThreads).set({ updatedAt: new Date() }).where(eq(chatThreads.id, threadId));
}

/** The member's most recent thread, for restoring the chat on /learn. */
export async function latestThread(userId: string) {
  const [t] = await db()
    .select({ id: chatThreads.id })
    .from(chatThreads)
    .where(eq(chatThreads.userId, userId))
    .orderBy(desc(chatThreads.updatedAt))
    .limit(1);
  if (!t) return null;
  return { id: t.id, messages: await threadTurns(t.id) };
}
