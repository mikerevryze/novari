CREATE TYPE "public"."check_in_kind" AS ENUM('daily', 'day30');--> statement-breakpoint
CREATE TYPE "public"."dose_status" AS ENUM('taken', 'skipped', 'late');--> statement-breakpoint
CREATE TYPE "public"."log_source" AS ENUM('app', 'sms');--> statement-breakpoint
CREATE TYPE "public"."metric_source" AS ENUM('manual', 'apple_health', 'health_connect');--> statement-breakpoint
CREATE TYPE "public"."metric_type" AS ENUM('sleep_minutes', 'resting_hr', 'hrv', 'steps', 'weight', 'workout_minutes', 'body_fat');--> statement-breakpoint
CREATE TYPE "public"."protocol_status" AS ENUM('active', 'paused', 'ended');--> statement-breakpoint
CREATE TABLE "check_ins" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"date" date NOT NULL,
	"kind" "check_in_kind" DEFAULT 'daily' NOT NULL,
	"energy" smallint NOT NULL,
	"sleep_quality" smallint NOT NULL,
	"recovery" smallint NOT NULL,
	"mood" smallint NOT NULL,
	"soreness" smallint NOT NULL,
	"note" text,
	"extra" jsonb,
	"source" "log_source" DEFAULT 'app' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "dose_logs" (
	"id" serial PRIMARY KEY NOT NULL,
	"protocol_item_id" text NOT NULL,
	"user_id" text NOT NULL,
	"scheduled_for" timestamp with time zone NOT NULL,
	"taken_at" timestamp with time zone,
	"status" "dose_status" NOT NULL,
	"note" text,
	"source" "log_source" DEFAULT 'app' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "metrics" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"type" "metric_type" NOT NULL,
	"value" double precision NOT NULL,
	"unit" text NOT NULL,
	"recorded_at" timestamp with time zone NOT NULL,
	"source" "metric_source" DEFAULT 'manual' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "protocol_items" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"product_id" integer,
	"custom_name" text,
	"dose_label" text NOT NULL,
	"days_of_week" smallint[] NOT NULL,
	"times" text[] NOT NULL,
	"start_date" date NOT NULL,
	"end_date" date,
	"status" "protocol_status" DEFAULT 'active' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sms_reminders" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"kind" text NOT NULL,
	"slot_key" text NOT NULL,
	"refs" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"provider_message_id" text,
	"sent_at" timestamp with time zone DEFAULT now() NOT NULL,
	"answered_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "timezone" text DEFAULT 'America/New_York' NOT NULL;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "phone" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "sms_enabled" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "sms_consent_at" timestamp;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "sms_consent_version" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "check_in_time" text DEFAULT '20:00' NOT NULL;--> statement-breakpoint
ALTER TABLE "check_ins" ADD CONSTRAINT "check_ins_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dose_logs" ADD CONSTRAINT "dose_logs_protocol_item_id_protocol_items_id_fk" FOREIGN KEY ("protocol_item_id") REFERENCES "public"."protocol_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dose_logs" ADD CONSTRAINT "dose_logs_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "metrics" ADD CONSTRAINT "metrics_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "protocol_items" ADD CONSTRAINT "protocol_items_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "protocol_items" ADD CONSTRAINT "protocol_items_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sms_reminders" ADD CONSTRAINT "sms_reminders_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "check_ins_day_idx" ON "check_ins" USING btree ("user_id","date","kind");--> statement-breakpoint
CREATE UNIQUE INDEX "dose_logs_slot_idx" ON "dose_logs" USING btree ("protocol_item_id","scheduled_for");--> statement-breakpoint
CREATE INDEX "dose_logs_user_idx" ON "dose_logs" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "metrics_idem_idx" ON "metrics" USING btree ("user_id","type","recorded_at","source");--> statement-breakpoint
CREATE INDEX "protocol_items_user_idx" ON "protocol_items" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "sms_reminders_slot_idx" ON "sms_reminders" USING btree ("user_id","slot_key");--> statement-breakpoint
ALTER TABLE "user" ADD CONSTRAINT "user_phone_unique" UNIQUE("phone");