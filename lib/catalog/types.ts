/**
 * Shapes of data/catalog.seed.json (committed, retail data only) and data/costs.json
 * (gitignored, wholesale costs). Cost data must never reach the client.
 */

export type Form =
  | "injection" | "oral" | "sublingual" | "cream" | "nasal" | "capsule" | "tablet" | "troche" | "patch";

export type ProductStatus = "active" | "coming_soon" | "out_of_stock";
export type Supplier = "a" | "b";

export type GoalTag =
  | "recovery" | "sleep" | "energy" | "longevity" | "focus" | "weight" | "hormones" | "sexual_health" | "hair";

export type SeedCategory = { slug: string; name: string; goalTags: GoalTag[]; sortOrder: number };

export type SeedVariant = {
  slug: string;
  label: string;
  /** Retail price in cents. null renders as [PRICE]. */
  price: number | null;
};

/** The other supplier's listing for the same product. Lives only in data/costs.json. */
export type SeedSupplierOffer = { supplier: Supplier; label: string; supplierCost: number | null; supplierPrice: number | null };

export type SeedProduct = {
  slug: string;
  name: string;
  categorySlug: string;
  summary: string;
  form: Form;
  supplyNote: string | null;
  restrictedStates: string[];
  requiredLabPanelSlugs: string[];
  controlled: boolean;
  needsRename: boolean;
  status: ProductStatus;
  goalTags: GoalTag[];
  supplier: Supplier;
  intakeSku: string;
  variants: SeedVariant[];
};

export type LabTier = "required" | "optional" | "advanced" | "at_home";

export type SeedLabPanel = {
  slug: string;
  name: string;
  tier: LabTier;
  markers: string[];
  requirementNote: string | null;
  price: number | null;
  priceNyNj: number | null;
  collection: "lab_visit" | "at_home_kit";
  featured: boolean;
  requiredForProductSlugs: string[];
};

export type CatalogSeed = {
  generatedAt: string;
  categories: SeedCategory[];
  products: SeedProduct[];
  labPanels: SeedLabPanel[];
};

/** data/costs.json. Gitignored. Keys are "productSlug/variantSlug" for variants and lab slugs for labs. */
export type CostsFile = {
  generatedAt: string;
  variants: Record<string, number | null>;
  offers: Record<string, SeedSupplierOffer[]>;
  labs: Record<string, { supplierCost: number | null; supplierCostNyNj: number | null }>;
};
