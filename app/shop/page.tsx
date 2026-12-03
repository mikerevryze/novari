import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CategoryTabs } from "@/components/catalog/CategoryTabs";
import { ProductCard } from "@/components/catalog/ProductCard";
import { StatePicker } from "@/components/catalog/StatePicker";
import { StickyQuizCta } from "@/components/StickyQuizCta";
import { getCategories, getProducts } from "@/lib/catalog/repo";
import { shopCopy } from "@/lib/copy/catalog";
import { DISCLAIMERS } from "@/lib/compliance";

export const metadata: Metadata = { title: shopCopy.title, description: shopCopy.description };

export default async function ShopPage({ searchParams }: PageProps<"/shop">) {
  const categories = await getCategories();
  return (
    <section className="shell pb-16 pt-4 md:pt-6">
      <div data-header="sand" className="rounded-panel bg-sand px-6 py-10 md:px-12 md:py-16">
        <p className="label text-midnight/70">Shop</p>
        <h1 className="mt-3 max-w-4xl text-4xl leading-[1.05] md:text-7xl">{shopCopy.heading}</h1>
        <p className="mt-4 max-w-2xl text-lg text-midnight/80">{shopCopy.intro}</p>
        <div className="mt-8 max-w-xl">
          <StatePicker prompt />
        </div>
      </div>
      <div className="mt-8">
        <CategoryTabs categories={categories} active={null} />
      </div>
      <Suspense fallback={<GridSkeleton />}>
        <FilteredGrid searchParams={searchParams} />
      </Suspense>
      <p className="mt-12 text-sm text-slate">{DISCLAIMERS.product}</p>
      <StickyQuizCta />
    </section>
  );
}

async function FilteredGrid({ searchParams }: { searchParams: PageProps<"/shop">["searchParams"] }) {
  const { goal } = await searchParams;
  const goalTag = typeof goal === "string" ? goal : null;
  const [products, categories] = await Promise.all([getProducts(), getCategories()]);
  const filtered = goalTag ? products.filter((p) => p.goalTags.includes(goalTag as never)) : products;

  return (
    <>
      {goalTag && (
        <p className="mt-6 font-mono text-sm">
          {String(filtered.length).padStart(2, "0")} options for {goalTag.replace("_", " ")} ·{" "}
          <Link href="/shop" className="underline">Show all</Link>
        </p>
      )}
      {categories.map((c) => {
        const items = filtered.filter((p) => p.categorySlug === c.slug);
        if (!items.length) return null;
        return (
          <section key={c.slug} aria-labelledby={`cat-${c.slug}`} className="mt-10">
            <h2 id={`cat-${c.slug}`} className="text-2xl md:text-3xl">
              {c.name} <span className="font-mono text-base font-medium text-slate">{items.length}</span>
            </h2>
            <ul className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {items.map((p) => (
                <ProductCard key={p.slug} product={p} />
              ))}
            </ul>
          </section>
        );
      })}
    </>
  );
}

function GridSkeleton() {
  return <div className="mt-10 h-96 rounded-card bg-paper ring-1 ring-line" aria-hidden="true" />;
}
