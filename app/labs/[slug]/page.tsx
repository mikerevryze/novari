import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { buttonClass } from "@/components/Button";
import { LabPrice } from "@/components/catalog/LabPrice";
import { getLabPanels } from "@/lib/catalog/repo";
import { labMeta } from "@/lib/copy/catalog";
import { DISCLAIMERS } from "@/lib/compliance";

export async function generateStaticParams() {
  return (await getLabPanels()).map((l) => ({ slug: l.slug }));
}

export async function generateMetadata({ params }: PageProps<"/labs/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const lab = (await getLabPanels()).find((l) => l.slug === slug);
  if (!lab) return {};
  const meta = labMeta(lab.tier);
  return { ...meta, openGraph: meta };
}

export default async function LabPage({ params }: PageProps<"/labs/[slug]">) {
  const { slug } = await params;
  const lab = (await getLabPanels()).find((l) => l.slug === slug);
  if (!lab) notFound();

  return (
    <article className="mx-auto max-w-3xl px-4 py-8">
      <nav aria-label="Breadcrumb" className="label text-slate">
        <Link href="/labs" className="underline-offset-4 hover:underline">Labs</Link>
      </nav>
      <p className="label mt-4 text-slate">
        {lab.collection === "at_home_kit" ? "At-home kit" : "Lab visit"} · {lab.markers.length} markers
      </p>
      <h1 className="mt-2 text-3xl md:text-4xl">{lab.name}</h1>
      {lab.requirementNote && <p className="mt-3 text-lg text-slate">{lab.requirementNote}</p>}

      <div className="mt-6 rounded-card border border-line bg-paper p-5">
        <div className="flex items-center justify-between">
          <span className="label text-slate">Price</span>
          <LabPrice price={lab.price} priceNyNj={lab.priceNyNj} />
        </div>
        <p className="mt-2 text-sm text-slate">
          {lab.collection === "at_home_kit"
            ? "Kit ships to you in 2 to 5 business days. You ship the sample back overnight in the prepaid box."
            : "Processed at a CLIA-certified reference lab near you. NY and NJ use a different lab partner."}
        </p>
        <a href={`/intake?kind=lab&sku=${encodeURIComponent(lab.slug)}`} className={buttonClass("primary", "mt-5 w-full")}>
          Order this panel
        </a>
      </div>

      <section aria-labelledby="markers-heading" className="mt-8">
        <h2 id="markers-heading" className="text-xl">What it measures</h2>
        <ul className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-2">
          {lab.markers.map((m) => (
            <li key={m} className="border-b border-line py-2">{m}</li>
          ))}
        </ul>
      </section>

      {lab.requiredFor.length > 0 && (
        <section aria-labelledby="req-heading" className="mt-8">
          <h2 id="req-heading" className="text-xl">Required for {lab.requiredFor.length} options</h2>
          <ul className="mt-3 space-y-2">
            {lab.requiredFor.map((p) => (
              <li key={p.slug}>
                <Link href={`/shop/${p.categorySlug}/${p.slug}`} className="underline underline-offset-4">{p.name}</Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="mt-10 rounded-card border border-line bg-paper p-5 text-sm text-slate">{DISCLAIMERS.labs}</p>
    </article>
  );
}
