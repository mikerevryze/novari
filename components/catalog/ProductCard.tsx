import Link from "next/link";
import { ArrowIcon } from "@/components/Button";
import { Art } from "@/components/Art";
import type { PublicProduct } from "@/lib/catalog/public";
import { CATEGORY_TONE, renderFor } from "@/lib/design/worlds";
import { formatPrice } from "@/lib/states";
import { Availability } from "./Availability";

const formLabel: Record<string, string> = {
  injection: "Injection", oral: "Oral", sublingual: "Under the tongue", cream: "Cream", nasal: "Nasal spray",
  capsule: "Capsule", tablet: "Tablet", troche: "Troche", patch: "Patch",
};

export function fromPrice(p: PublicProduct) {
  const prices = p.variants.map((v) => v.price).filter((x): x is number => x != null);
  if (!prices.length) return formatPrice(null);
  const min = Math.min(...prices);
  return `${p.variants.length > 1 ? "From " : ""}${formatPrice(min)}`;
}

/** The colored image area for a product: its category tone with a render of its form. */
export function ProductArt({ product, className = "", avoid }: { product: { categorySlug: string; form: string }; className?: string; /** Use cream instead when the tone matches this panel color. */ avoid?: string }) {
  const tone = CATEGORY_TONE[product.categorySlug] ?? "bg-sand";
  return (
    <span className={`relative block overflow-hidden ${avoid && avoid.split(" ").includes(tone) ? "bg-cream" : tone} ${className}`}>
      <span aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgb(255_255_255/0.45),transparent_60%)]" />
      <Art slot={renderFor(product.form)} sizes="(min-width: 1024px) 300px, 60vw" className="relative mx-auto h-full w-auto transition-transform duration-500 group-hover:-rotate-3 group-hover:scale-105" />
    </span>
  );
}

export function ProductCard({ product }: { product: PublicProduct }) {
  return (
    <li>
      <Link
        href={`/shop/${product.categorySlug}/${product.slug}`}
        className="lift nudge-parent group flex h-full flex-col overflow-hidden rounded-card bg-paper ring-1 ring-line"
      >
        <span className="relative block">
          <ProductArt product={product} className="aspect-[4/3] py-4" />
          <span className="absolute left-3 top-3">
            <Availability restrictedStates={product.restrictedStates} status={product.status} chip />
          </span>
        </span>
        <span className="flex flex-1 flex-col p-5">
          <span className="label text-slate">
            {formLabel[product.form]}
            {product.supplyNote ? ` · ${product.supplyNote}` : ""}
          </span>
          <span className="mt-2 font-heading text-2xl font-semibold leading-tight">{product.name}</span>
          <span className="mt-2 flex-1 text-slate">{product.summary}</span>
          <span className="mt-5 flex items-center justify-between gap-2">
            <span className="font-mono text-lg font-medium">{fromPrice(product)}</span>
            <span aria-hidden="true" className="nudge grid size-10 place-items-center rounded-full bg-midnight text-paper"><ArrowIcon /></span>
          </span>
          {product.requiredLabs.length > 0 && <span className="mt-2 text-sm text-slate">Labs required first</span>}
        </span>
      </Link>
    </li>
  );
}

export { formLabel };
