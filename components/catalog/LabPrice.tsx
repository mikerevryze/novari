"use client";

import { formatPrice, usesNyNjLabPricing } from "@/lib/states";
import { useVisitorState } from "./visitor-state";

/** Shows the NY/NJ price when the visitor's state is NY or NJ and a NY/NJ price exists. */
export function LabPrice({ price, priceNyNj }: { price: number | null; priceNyNj: number | null }) {
  const state = useVisitorState();
  const nynj = usesNyNjLabPricing(state) && priceNyNj != null;
  return (
    <span className="font-mono font-medium">
      {formatPrice(nynj ? priceNyNj : price)}
      {nynj && <span className="text-sm text-slate"> NY/NJ</span>}
    </span>
  );
}
