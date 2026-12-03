"use client";

import { useId, useState } from "react";
import type { PublicVariant } from "@/lib/catalog/public";
import type { ProductStatus } from "@/lib/catalog/types";
import { formatPrice, isAvailableIn, stateName } from "@/lib/states";
import { buttonClass } from "@/components/Button";
import { StatePicker } from "./StatePicker";
import { useHydrated, useVisitorState } from "./visitor-state";

type Props = {
  sku: string;
  variants: PublicVariant[];
  restrictedStates: string[];
  status: ProductStatus;
};

/** Variant picker plus the screen's one primary (Dawn) button. */
export function ProductPurchase({ sku, variants, restrictedStates, status }: Props) {
  const [variant, setVariant] = useState(variants[0]?.slug ?? "");
  const state = useVisitorState();
  const hydrated = useHydrated();
  const groupId = useId();
  const selected = variants.find((v) => v.slug === variant);

  const blocked =
    status === "coming_soon" ? "Coming soon"
    : status === "out_of_stock" ? "Out of stock"
    : !variants.length ? "Coming soon"
    : !hydrated || !state ? "Choose your state to start"
    : !isAvailableIn(restrictedStates, state) ? `Not available in ${stateName(state)}`
    : null;

  return (
    <div className="space-y-5">
      {variants.length > 0 && (
        <fieldset>
          <legend id={groupId} className="label text-slate">
            {variants.length > 1 ? `${variants.length} options` : "Option"}
          </legend>
          <div className="mt-2 grid gap-2">
            {variants.map((v) => (
              <label
                key={v.slug}
                className="flex min-h-tap cursor-pointer items-center justify-between gap-3 rounded-button border border-line bg-paper px-4 py-2 has-checked:border-midnight has-checked:ring-1 has-checked:ring-midnight has-focus-visible:outline-3 has-focus-visible:outline-midnight"
              >
                <span className="flex items-center gap-3">
                  <input
                    type="radio"
                    name={`${sku}-variant`}
                    value={v.slug}
                    checked={variant === v.slug}
                    onChange={() => setVariant(v.slug)}
                    className="size-4 accent-midnight"
                  />
                  <span>{v.label}</span>
                </span>
                <span className="font-mono font-medium">{formatPrice(v.price)}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {hydrated && !state && status === "active" && <StatePicker prompt />}

      {blocked ? (
        <button type="button" disabled className={buttonClass("secondary", "w-full")} aria-describedby={groupId}>
          {blocked}
        </button>
      ) : (
        <a
          href={`/intake?sku=${encodeURIComponent(sku)}&variant=${encodeURIComponent(variant)}`}
          className={buttonClass("primary", "w-full")}
        >
          Start with a provider{selected?.price != null ? ` · ${formatPrice(selected.price)}` : ""}
        </a>
      )}
      <p className="text-sm text-slate">
        You finish a short medical intake on our telehealth partner&apos;s secure page. A provider reviews it and decides if a prescription fits.
      </p>
    </div>
  );
}
