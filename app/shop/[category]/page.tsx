import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CategoryTabs } from "@/components/catalog/CategoryTabs";
import { ProductCard } from "@/components/catalog/ProductCard";
import { StatePicker } from "@/components/catalog/StatePicker";
import { getCategories, getProducts } from "@/lib/catalog/repo";
import { categoryCopy } from "@/lib/copy/catalog";
import { DISCLAIMERS } from "@/lib/compliance";

export async function generateStaticParams() {
  return (await getCategories()).map((c) => ({ category: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/shop/[category]">): Promise<Metadata> {
  const { category } = await params;
  const copy = categoryCopy[category];
  return copy ? { title: copy.title, description: copy.description, openGraph: { title: copy.title, description: copy.description } } : {};
}

export default async function CategoryPage({ params }: PageProps<"/shop/[category]">) {
  const { category } = await params;
  const categories = await getCategories();
  const cat = categories.find((c) => c.slug === category);
  if (!cat) notFound();
  const products = (await getProducts()).filter((p) => p.categorySlug === category);
  const copy = categoryCopy[category];

  return (
    <section className="mx-auto max-w-6xl px-4 py-10">
      <p className="label text-slate">Shop · {String(products.length).padStart(2, "0")} options</p>
      <h1 className="mt-2 text-3xl md:text-4xl">{cat.name}</h1>
      {copy && <p className="mt-3 max-w-2xl text-slate">{copy.intro}</p>}
      <div className="mt-6">
        <StatePicker prompt />
      </div>
      <div className="mt-8">
        <CategoryTabs categories={categories} active={category} />
      </div>
      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {products.map((p) => (
          <ProductCard key={p.slug} product={p} />
        ))}
      </ul>
      <p className="mt-10 text-sm text-slate">{DISCLAIMERS.product}</p>
    </section>
  );
}
