import {
  boolean, integer, jsonb, pgEnum, pgTable, primaryKey, serial, text, timestamp, uniqueIndex,
} from "drizzle-orm/pg-core";

// ---------- catalog (phase 2) ----------

export const productForm = pgEnum("product_form", [
  "injection", "oral", "sublingual", "cream", "nasal", "capsule", "tablet", "troche", "patch",
]);
export const productStatus = pgEnum("product_status", ["active", "coming_soon", "out_of_stock"]);
export const supplier = pgEnum("supplier", ["a", "b"]);
export const labTier = pgEnum("lab_tier", ["required", "optional", "advanced", "at_home"]);
export const labCollection = pgEnum("lab_collection", ["lab_visit", "at_home_kit"]);

export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  goalTags: text("goal_tags").array().notNull().default([]),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  categoryId: integer("category_id").notNull().references(() => categories.id),
  summary: text("summary").notNull(),
  form: productForm("form").notNull(),
  supplyNote: text("supply_note"),
  restrictedStates: text("restricted_states").array().notNull().default([]),
  controlled: boolean("controlled").notNull().default(false),
  needsRename: boolean("needs_rename").notNull().default(false),
  status: productStatus("status").notNull().default("active"),
  goalTags: text("goal_tags").array().notNull().default([]),
  supplier: supplier("supplier").notNull(),
  intakeSku: text("intake_sku").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const variants = pgTable(
  "variants",
  {
    id: serial("id").primaryKey(),
    productId: integer("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
    slug: text("slug").notNull(),
    label: text("label").notNull(),
    /** Retail price in cents. null renders as [PRICE]. */
    price: integer("price"),
    /** Wholesale cost in cents. SERVER ONLY: never select this in a query that feeds a page or API. */
    supplierCost: integer("supplier_cost"),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [uniqueIndex("variants_product_slug").on(t.productId, t.slug)],
);

/** The other supplier's listing for a product. SERVER ONLY. */
export const supplierOffers = pgTable("supplier_offers", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  supplier: supplier("supplier").notNull(),
  label: text("label").notNull(),
  supplierCost: integer("supplier_cost"),
  supplierPrice: integer("supplier_price"),
});

export const labPanels = pgTable("lab_panels", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  tier: labTier("tier").notNull(),
  markers: text("markers").array().notNull().default([]),
  requirementNote: text("requirement_note"),
  price: integer("price"),
  priceNyNj: integer("price_ny_nj"),
  /** SERVER ONLY */
  supplierCost: integer("supplier_cost"),
  /** SERVER ONLY */
  supplierCostNyNj: integer("supplier_cost_ny_nj"),
  collection: labCollection("collection").notNull(),
  featured: boolean("featured").notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const productRequiredLabs = pgTable(
  "product_required_labs",
  {
    productId: integer("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
    labPanelId: integer("lab_panel_id").notNull().references(() => labPanels.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.productId, t.labPanelId] })],
);

export const seedRuns = pgTable("seed_runs", {
  id: serial("id").primaryKey(),
  ranAt: timestamp("ran_at").notNull().defaultNow(),
  seedGeneratedAt: text("seed_generated_at").notNull(),
  withCosts: boolean("with_costs").notNull(),
});

// ---------- auth (Auth.js Drizzle adapter tables) + members ----------



export const users = pgTable("user", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: text("name"),
  email: text("email").unique(),
  emailVerified: timestamp("emailVerified", { mode: "date" }),
  image: text("image"),
  /** Two-letter state code, saved from the quiz or the catalog state picker. */
  state: text("state"),
  marketingOptIn: boolean("marketing_opt_in").notNull().default(false),
  createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
});

export const accounts = pgTable(
  "account",
  {
    userId: text("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("providerAccountId").notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (t) => [primaryKey({ columns: [t.provider, t.providerAccountId] })],
);

export const sessions = pgTable("session", {
  sessionToken: text("sessionToken").primaryKey(),
  userId: text("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  expires: timestamp("expires", { mode: "date" }).notNull(),
});

export const verificationTokens = pgTable(
  "verificationToken",
  {
    identifier: text("identifier").notNull(),
    token: text("token").notNull(),
    expires: timestamp("expires", { mode: "date" }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.identifier, t.token] })],
);

/**
 * Saved quiz results. Stores ONLY goal tags and the result list (product slugs + reasons),
 * never the raw answers. Attribution (studio, UTM) is kept so leads can be traced to a studio.
 */
export const quizResults = pgTable("quiz_results", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  goalTags: text("goal_tags").array().notNull(),
  results: jsonb("results").$type<{ slug: string; reason: string }[]>().notNull(),
  baselineLab: text("baseline_lab"),
  state: text("state"),
  studio: text("studio"),
  utm: jsonb("utm").$type<Record<string, string>>(),
  createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
});
