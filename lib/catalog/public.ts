/**
 * Public catalog shapes: what pages and API responses receive.
 * These deliberately have no cost fields. tests/unit/no-cost-leak.test.ts enforces it.
 */
import type { Form, GoalTag, LabTier, ProductStatus } from "./types";

export type PublicCategory = { slug: string; name: string; goalTags: GoalTag[] };

export type PublicVariant = { slug: string; label: string; price: number | null };

export type PublicLabRef = { slug: string; name: string; requirementNote: string | null };

export type PublicProduct = {
  slug: string;
  name: string;
  categorySlug: string;
  categoryName: string;
  summary: string;
  form: Form;
  supplyNote: string | null;
  restrictedStates: string[];
  controlled: boolean;
  status: ProductStatus;
  goalTags: GoalTag[];
  intakeSku: string;
  variants: PublicVariant[];
  requiredLabs: PublicLabRef[];
};

export type PublicLabPanel = {
  slug: string;
  name: string;
  tier: LabTier;
  markers: string[];
  requirementNote: string | null;
  price: number | null;
  priceNyNj: number | null;
  collection: "lab_visit" | "at_home_kit";
  featured: boolean;
  requiredFor: { slug: string; name: string; categorySlug: string }[];
};

/** Keys that must never appear in anything sent to a browser. */
export const FORBIDDEN_PUBLIC_KEYS = ["supplierCost", "supplier_cost", "supplierCostNyNj", "supplierPrice", "supplierOffers", "alternates"];
