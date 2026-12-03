import { savedQuiz } from "@/lib/chat/quiz-context";
import { db } from "@/lib/db";
import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import { auth } from "@/auth";
import { Chat } from "@/components/chat/Chat";
import { getProduct } from "@/lib/catalog/repo";
import { latestThread } from "@/lib/chat/history";
import { learnCopy as c } from "@/lib/copy/learn";
import { getArticles } from "@/lib/library/articles";

export const metadata: Metadata = { ...c.meta, openGraph: c.meta };

export default async function LearnPage({ searchParams }: PageProps<"/learn">) {
  const articles = await getArticles();
  return (
    <Suspense fallback={<div className="mx-auto min-h-[calc(100dvh-4rem)] max-w-3xl" aria-busy="true" />}>
      <ChatLoader searchParams={searchParams} library={articles.map(({ slug, title, summary }) => ({ slug, title, summary }))} />
    </Suspense>
  );
}

async function ChatLoader({ searchParams, library }: { searchParams: PageProps<"/learn">["searchParams"]; library: { slug: string; title: string; summary: string }[] }) {
  const q = await searchParams;
  // auth() reads random values; keep it out of the prerendered shell.
  await io();
  const slug = typeof q.product === "string" ? q.product : null;
  const [session, product] = await Promise.all([auth(), slug ? getProduct(slug) : null]);
  const userId = session?.user?.id;
  const [thread, quiz] = userId ? await Promise.all([latestThread(userId), savedQuiz(db(), userId)]) : [null, null];
  return (
    <Chat
      key={thread?.id ?? "anon"}
      initial={thread?.messages ?? []}
      threadId={thread?.id ?? null}
      signedIn={!!userId}
      product={product ? { slug: product.slug, name: product.name } : null}
      library={library}
      hasSavedQuiz={!!quiz}
    />
  );
}
