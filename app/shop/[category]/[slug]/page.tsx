import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ButtonLink } from "@/components/Button";
import { Availability } from "@/components/catalog/Availability";
import { formLabel, ProductArt, ProductCard } from "@/components/catalog/ProductCard";
import { ProductPurchase } from "@/components/catalog/ProductPurchase";
import { getProducts } from "@/lib/catalog/repo";
import { productMeta, productQuestions } from "@/lib/copy/catalog";
import { DISCLAIMERS } from "@/lib/compliance";

export async function generateStaticParams() {
  return (await getProducts()).map((p) => ({ category: p.categorySlug, slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/shop/[category]/[slug]">): Promise<Metadata> {
  const { category } = await params;
  const meta = productMeta(category);
  return { ...meta, openGraph: meta };
}

export default async function ProductPage({ params, searchParams }: PageProps<"/shop/[category]/[slug]">) {
  const { category, slug } = await params;
  const all = await getProducts();
  const product = all.find((p) => p.slug === slug && p.categorySlug === category);
  if (!product) notFound();
  const related = all.filter((p) => p.categorySlug === category && p.slug !== slug && p.status === "active").slice(0, 3);
  const questions = productQuestions(product);

  return (
    <article className="shell py-8">
      <nav aria-label="Breadcrumb" className="label text-slate">
        <Link href="/shop" className="underline-offset-4 hover:underline">Shop</Link> /{" "}
        <Link href={`/shop/${category}`} className="underline-offset-4 hover:underline">{product.categoryName}</Link>
      </nav>

      <div className="mt-4 grid gap-8 md:grid-cols-[1fr_400px]">
        <div>
          <ProductArt product={product} className="mb-8 aspect-[16/9] rounded-panel py-6 md:aspect-[2/1]" />
          <p className="label text-slate">
            {formLabel[product.form]}
            {product.supplyNote ? ` · ${product.supplyNote}` : ""}
          </p>
          <h1 className="mt-2 text-4xl leading-tight md:text-6xl">{product.name}</h1>
          <p className="mt-3 text-lg text-slate">{product.summary}</p>
          <div className="mt-3">
            <Availability restrictedStates={product.restrictedStates} status={product.status} />
          </div>
          <Suspense>
            <Notices searchParams={searchParams} />
          </Suspense>
        </div>

        <aside className="rounded-card border border-line bg-paper p-5 md:row-span-3">
          <ProductPurchase
            sku={product.slug}
            variants={product.variants}
            restrictedStates={product.restrictedStates}
            status={product.status}
          />
        </aside>

        {product.requiredLabs.length > 0 && (
          <section aria-labelledby="labs-heading" className="rounded-card border border-line bg-paper p-5">
            <h2 id="labs-heading" className="text-lg">
              {product.requiredLabs.length} required lab panel{product.requiredLabs.length > 1 ? "s" : ""}
            </h2>
            <ul className="mt-3 space-y-3">
              {product.requiredLabs.map((l) => (
                <li key={l.slug} className="flex gap-3">
                  <span aria-hidden="true" className="mt-1 inline-block size-4 shrink-0 rounded border-2 border-midnight" />
                  <span>
                    <Link href={`/labs/${l.slug}`} className="font-medium underline underline-offset-4">{l.name}</Link>
                    {l.requirementNote && <span className="block text-sm text-slate">{l.requirementNote}</span>}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section aria-labelledby="faq-heading">
          <h2 id="faq-heading" className="text-xl">What people ask about</h2>
          <dl className="mt-3 divide-y divide-line border-y border-line">
            {questions.map((item) => (
              <div key={item.q} className="py-4">
                <dt className="font-medium">{item.q}</dt>
                <dd className="mt-1 text-slate">{item.a}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-5">
            <ButtonLink href={`/learn?product=${product.slug}`} variant="ghost">
              Ask about this
            </ButtonLink>
          </div>
        </section>
      </div>

      <section aria-label="Required information" className="mt-10 space-y-2 rounded-card border border-line bg-paper p-5 text-sm text-slate">
        <p>{DISCLAIMERS.product}</p>
        <p>{DISCLAIMERS.compounded}</p>
      </section>

      {related.length > 0 && (
        <section aria-labelledby="related-heading" className="mt-12">
          <h2 id="related-heading" className="text-xl">Related options</h2>
          <ul className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.slug} product={p} />
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}

async function Notices({ searchParams }: { searchParams: PageProps<"/shop/[category]/[slug]">["searchParams"] }) {
  const q = await searchParams;
  if (q.unavailable) {
    return <p role="alert" className="mt-4 rounded-button border border-flare p-3 text-flare">This option is not available in your state.</p>;
  }
  if (q.needState) {
    return <p role="alert" className="mt-4 rounded-button border border-flare p-3 text-flare">Choose your state to start.</p>;
  }
  return null;
}
