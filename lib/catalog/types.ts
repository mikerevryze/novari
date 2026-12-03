/** Shapes of data/catalog.seed.json. Fields marked server-only must never reach the client. */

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
  /** server-only */
  supplierCost: number | null;
};

/** The other supplier's listing for the same product. server-only. */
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
  /** server-only */
  alternates: SeedSupplierOffer[];
};

export type LabTier = "comprehensive" | "required" | "optional" | "advanced" | "at_home";

export type SeedLabPanel = {
  slug: string;
  name: string;
  tier: LabTier;
  markers: string[];
  requirementNote: string | null;
  price: number | null;
  priceNyNj: number | null;
  /** server-only */
  supplierCost: number | null;
  /** server-only */
  supplierCostNyNj: number | null;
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
