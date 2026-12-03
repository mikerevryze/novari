"use client";

import { isAvailableIn, stateName } from "@/lib/states";
import type { ProductStatus } from "@/lib/catalog/types";
import { useVisitorState } from "./visitor-state";

/** Small status line on product cards and pages. */
export function Availability({ restrictedStates, status, chip = false }: { restrictedStates: string[]; status: ProductStatus; chip?: boolean }) {
  const state = useVisitorState();
  const pill = chip ? "rounded-full bg-paper px-3 py-1.5 shadow-sm " : "";
  if (status === "coming_soon") return <span className={`label ${pill}text-slate`}>Coming soon</span>;
  if (status === "out_of_stock") return <span className={`label ${pill}text-slate`}>Out of stock</span>;
  if (!state) return null;
  if (!isAvailableIn(restrictedStates, state)) return <span className={`label ${pill}text-flare`}>Not available in {stateName(state)}</span>;
  return <span className={`label ${pill}text-tide`}>{chip && <span aria-hidden="true">● </span>}Available in {stateName(state)}</span>;
}
