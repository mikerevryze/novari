"use client";

import { isAvailableIn, stateName } from "@/lib/states";
import type { ProductStatus } from "@/lib/catalog/types";
import { useVisitorState } from "./visitor-state";

/** Small status line on product cards and pages. */
export function Availability({ restrictedStates, status }: { restrictedStates: string[]; status: ProductStatus }) {
  const state = useVisitorState();
  if (status === "coming_soon") return <span className="label text-slate">Coming soon</span>;
  if (status === "out_of_stock") return <span className="label text-slate">Out of stock</span>;
  if (!state) return null;
  if (!isAvailableIn(restrictedStates, state)) return <span className="label text-flare">Not available in {stateName(state)}</span>;
  return <span className="label text-tide">Available in {stateName(state)}</span>;
}
