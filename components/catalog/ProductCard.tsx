import Link from "next/link";
import type { PublicProduct } from "@/lib/catalog/public";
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

export function ProductCard({ product }: { product: PublicProduct }) {
  return (
    <li>
      <Link
        href={`/shop/${product.categorySlug}/${product.slug}`}
        className="flex h-full flex-col rounded-card border border-line bg-paper p-5 transition-colors hover:border-midnight"
      >
        <span className="label text-slate">
          {formLabel[product.form]}
          {product.supplyNote ? ` · ${product.supplyNote}` : ""}
        </span>
        <span className="mt-2 font-heading text-lg font-semibold">{product.name}</span>
        <span className="mt-1 flex-1 text-slate">{product.summary}</span>
        <span className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono font-medium">{fromPrice(product)}</span>
          <Availability restrictedStates={product.restrictedStates} status={product.status} />
        </span>
        {product.requiredLabs.length > 0 && <span className="mt-2 text-sm text-slate">Labs required first</span>}
      </Link>
    </li>
  );
}

export { formLabel };
