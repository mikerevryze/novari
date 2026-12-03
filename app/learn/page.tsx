import type { Metadata } from "next";
import Link from "next/link";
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
    <div className="mx-auto max-w-3xl px-4 pt-8">
      <p className="label text-slate">{c.label}</p>
      <h1 className="mt-2 text-3xl md:text-4xl">{c.title}</h1>
      <p className="mt-3 text-slate">{c.intro}</p>

      <div className="mt-6">
        <Suspense fallback={<p className="text-slate">Loading chat…</p>}>
          <ChatLoader searchParams={searchParams} />
        </Suspense>
      </div>

      <section aria-labelledby="library-heading" className="mt-12 pb-16">
        <h2 id="library-heading" className="text-xl">{c.libraryHeading}</h2>
        <ul className="mt-4 divide-y divide-line border-y border-line">
          {articles.map((a) => (
            <li key={a.slug}>
              <Link href={`/learn/${a.slug}`} className="block py-4 hover:bg-paper">
                <span className="font-medium underline-offset-4 hover:underline">{a.title}</span>
                <span className="mt-1 block text-sm text-slate">{a.summary}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

async function ChatLoader({ searchParams }: { searchParams: PageProps<"/learn">["searchParams"] }) {
  const q = await searchParams;
  // auth() reads random values; keep it out of the prerendered shell.
  await io();
  const slug = typeof q.product === "string" ? q.product : null;
  const [session, product] = await Promise.all([auth(), slug ? getProduct(slug) : null]);
  const userId = session?.user?.id;
  const thread = userId ? await latestThread(userId) : null;
  return (
    <Chat
      key={thread?.id ?? "anon"}
      initial={thread?.messages ?? []}
      threadId={thread?.id ?? null}
      signedIn={!!userId}
      product={product ? { slug: product.slug, name: product.name } : null}
    />
  );
}
