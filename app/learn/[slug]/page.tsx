import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ButtonLink } from "@/components/Button";
import { Markdown } from "@/components/Markdown";
import { DISCLAIMERS } from "@/lib/compliance";
import { getArticle, getArticles } from "@/lib/library/articles";

export async function generateStaticParams() {
  return (await getArticles()).map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: PageProps<"/learn/[slug]">): Promise<Metadata> {
  const a = await getArticle((await params).slug);
  if (!a) return {};
  // metaTitle/metaDescription are goal-level copy: the compliance test keeps compound names out.
  const meta = { title: a.metaTitle, description: a.metaDescription };
  return { ...meta, openGraph: meta };
}

export default async function ArticlePage({ params }: PageProps<"/learn/[slug]">) {
  const a = await getArticle((await params).slug);
  if (!a) notFound();
  return (
    <article className="mx-auto max-w-2xl px-4 py-8">
      <nav aria-label="Breadcrumb" className="label text-slate">
        <Link href="/learn" className="underline-offset-4 hover:underline">Learn</Link>
      </nav>
      <h1 className="mt-3 text-3xl md:text-4xl">{a.title}</h1>
      <p className="mt-3 text-lg text-slate">{a.summary}</p>
      {a.status === "placeholder" && (
        <p className="mt-3 font-mono text-sm text-slate">[PLACEHOLDER] Draft content. Pending clinical review.</p>
      )}
      <div className="mt-8 text-lg leading-relaxed">
        <Markdown source={a.body} />
      </div>
      <aside className="mt-10 space-y-2 rounded-card border border-line bg-paper p-5 text-sm text-slate">
        <p className="font-medium text-midnight">{DISCLAIMERS.education}</p>
        <p>{DISCLAIMERS.general}</p>
        <p>{DISCLAIMERS.compounded}</p>
      </aside>
      <div className="mt-8 flex flex-wrap gap-3">
        <ButtonLink href="/learn" variant="secondary">Ask a question</ButtonLink>
        <ButtonLink href="/quiz" variant="ghost">Take the 2-minute quiz</ButtonLink>
      </div>
    </article>
  );
}
