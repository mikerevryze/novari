CREATE TYPE "public"."lab_collection" AS ENUM('lab_visit', 'at_home_kit');--> statement-breakpoint
CREATE TYPE "public"."lab_tier" AS ENUM('required', 'optional', 'advanced', 'at_home');--> statement-breakpoint
CREATE TYPE "public"."product_form" AS ENUM('injection', 'oral', 'sublingual', 'cream', 'nasal', 'capsule', 'tablet', 'troche', 'patch');--> statement-breakpoint
CREATE TYPE "public"."product_status" AS ENUM('active', 'coming_soon', 'out_of_stock');--> statement-breakpoint
CREATE TYPE "public"."supplier" AS ENUM('a', 'b');--> statement-breakpoint
CREATE TABLE "categories" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"goal_tags" text[] DEFAULT '{}' NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "categories_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "lab_panels" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"tier" "lab_tier" NOT NULL,
	"markers" text[] DEFAULT '{}' NOT NULL,
	"requirement_note" text,
	"price" integer,
	"price_ny_nj" integer,
	"supplier_cost" integer,
	"supplier_cost_ny_nj" integer,
	"collection" "lab_collection" NOT NULL,
	"featured" boolean DEFAULT false NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "lab_panels_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "product_required_labs" (
	"product_id" integer NOT NULL,
	"lab_panel_id" integer NOT NULL,
	CONSTRAINT "product_required_labs_product_id_lab_panel_id_pk" PRIMARY KEY("product_id","lab_panel_id")
);
--> statement-breakpoint
CREATE TABLE "products" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"category_id" integer NOT NULL,
	"summary" text NOT NULL,
	"form" "product_form" NOT NULL,
	"supply_note" text,
	"restricted_states" text[] DEFAULT '{}' NOT NULL,
	"controlled" boolean DEFAULT false NOT NULL,
	"needs_rename" boolean DEFAULT false NOT NULL,
	"status" "product_status" DEFAULT 'active' NOT NULL,
	"goal_tags" text[] DEFAULT '{}' NOT NULL,
	"supplier" "supplier" NOT NULL,
	"intake_sku" text NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "products_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "seed_runs" (
	"id" serial PRIMARY KEY NOT NULL,
	"ran_at" timestamp DEFAULT now() NOT NULL,
	"seed_generated_at" text NOT NULL,
	"with_costs" boolean NOT NULL
);
--> statement-breakpoint
CREATE TABLE "supplier_offers" (
	"id" serial PRIMARY KEY NOT NULL,
	"product_id" integer NOT NULL,
	"supplier" "supplier" NOT NULL,
	"label" text NOT NULL,
	"supplier_cost" integer,
	"supplier_price" integer
);
--> statement-breakpoint
CREATE TABLE "variants" (
	"id" serial PRIMARY KEY NOT NULL,
	"product_id" integer NOT NULL,
	"slug" text NOT NULL,
	"label" text NOT NULL,
	"price" integer,
	"supplier_cost" integer,
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
ALTER TABLE "product_required_labs" ADD CONSTRAINT "product_required_labs_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_required_labs" ADD CONSTRAINT "product_required_labs_lab_panel_id_lab_panels_id_fk" FOREIGN KEY ("lab_panel_id") REFERENCES "public"."lab_panels"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "supplier_offers" ADD CONSTRAINT "supplier_offers_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "variants" ADD CONSTRAINT "variants_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "variants_product_slug" ON "variants" USING btree ("product_id","slug");