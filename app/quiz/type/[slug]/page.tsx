import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ButtonLink } from "@/components/Button";
import { TypeCard } from "@/components/quiz/TypeCard";
import { ALL_TYPES, typeFromSlug } from "@/lib/quiz/type";

export function generateStaticParams() {
  return ALL_TYPES.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: PageProps<"/quiz/type/[slug]">): Promise<Metadata> {
  const t = typeFromSlug((await params).slug);
  if (!t) return {};
  const title = `${t.title} · What's your Novari type?`;
  const description = `${t.lines[1]} Take the 2-minute quiz to find your type.`;
  return { title, description, openGraph: { title, description }, twitter: { card: "summary_large_image", title, description } };
}

/** What a friend sees when someone shares their type: the type only, then an invite to take the quiz. */
export default async function TypePage({ params }: PageProps<"/quiz/type/[slug]">) {
  const t = typeFromSlug((await params).slug);
  if (!t) notFound();
  return (
    <div className="surface-dark bg-midnight text-paper">
      <div className="mx-auto grid max-w-5xl items-center gap-10 px-4 py-12 md:grid-cols-2 md:py-20">
        <div className="animate-rise order-2 md:order-1">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-dawn">Someone sent you their type</p>
          <h1 className="mt-4 text-4xl leading-[1.05] md:text-5xl">
            They&apos;re {t.title}. What are you<span className="text-dawn">?</span>
          </h1>
          <p className="mt-4 text-lg text-paper/85">Two minutes, a few taps. Find your type and see what&apos;s worth talking through with a provider.</p>
          <ButtonLink href="/quiz" variant="primary" className="mt-8 w-full text-lg sm:w-auto sm:px-8">
            Find my type
          </ButtonLink>
        </div>
        <div className="animate-rise order-1 mx-auto w-full max-w-sm -rotate-2 md:order-2">
          <TypeCard type={t} showStats={false} className="shadow-2xl ring-1 ring-paper/10" />
        </div>
      </div>
    </div>
  );
}
