import type { Metadata } from "next";
import { notFound } from "next/navigation";

const pages = {
  terms: { title: "Terms of use" },
  privacy: { title: "Privacy policy" },
  "telehealth-consent": { title: "Telehealth consent" },
} as const;

type Slug = keyof typeof pages;

export function generateStaticParams() {
  return Object.keys(pages).map((page) => ({ page }));
}

export async function generateMetadata({ params }: PageProps<"/legal/[page]">): Promise<Metadata> {
  const { page } = await params;
  return { title: pages[page as Slug]?.title ?? "Legal" };
}

export default async function LegalPage({ params }: PageProps<"/legal/[page]">) {
  const { page } = await params;
  const entry = pages[page as Slug];
  if (!entry) notFound();
  return (
    <article className="mx-auto max-w-3xl px-4 py-16">
      <p className="label text-slate">Legal</p>
      <h1 className="mt-2 text-3xl md:text-4xl">{entry.title}</h1>
      <div className="mt-6 rounded-card border border-line bg-paper p-6">
        <p className="font-mono text-sm">[PLACEHOLDER]</p>
        <p className="mt-2 text-slate">Final legal copy is pending review.</p>
      </div>
    </article>
  );
}
