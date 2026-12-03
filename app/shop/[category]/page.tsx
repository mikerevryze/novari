import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CategoryTabs } from "@/components/catalog/CategoryTabs";
import { ProductCard } from "@/components/catalog/ProductCard";
import { StatePicker } from "@/components/catalog/StatePicker";
import { StickyQuizCta } from "@/components/StickyQuizCta";
import { CATEGORY_TONE } from "@/lib/design/worlds";
import { getCategories, getProducts } from "@/lib/catalog/repo";
import { categoryCopy } from "@/lib/copy/catalog";
import { DISCLAIMERS } from "@/lib/compliance";

/** Category tones dark enough to need light text in the header panel. */
const DARK_TONES = new Set(["focus-sleep", "energy-longevity", "mens-hormones"]);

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
    <section className="shell pb-16 pt-4 md:pt-6">
      <div data-header={DARK_TONES.has(category) ? "dark" : "sand"} className={`rounded-panel px-6 py-10 md:px-12 md:py-16 ${DARK_TONES.has(category) ? "surface-dark bg-midnight text-paper" : `${CATEGORY_TONE[category] ?? "bg-sand"} text-midnight`}`}>
        <p className="label opacity-75">Shop · {String(products.length).padStart(2, "0")} options</p>
        <h1 className="mt-3 text-4xl leading-[1.05] md:text-7xl">{cat.name}</h1>
        {copy && <p className="mt-4 max-w-2xl text-lg opacity-85">{copy.intro}</p>}
        <div className="mt-8 max-w-xl">
          <StatePicker prompt />
        </div>
      </div>
      <div className="mt-8">
        <CategoryTabs categories={categories} active={category} />
      </div>
      <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {products.map((p) => (
          <ProductCard key={p.slug} product={p} />
        ))}
      </ul>
      <p className="mt-12 text-sm text-slate">{DISCLAIMERS.product}</p>
      <StickyQuizCta />
    </section>
  );
}
