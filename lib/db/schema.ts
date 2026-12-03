import {
  boolean, customType, date, doublePrecision, index, integer, jsonb, pgEnum, pgTable, primaryKey, serial, smallint, text, timestamp,
  uniqueIndex,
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
  /** IANA time zone, used to schedule reminders and decide what "today" is. */
  timezone: text("timezone").notNull().default("America/New_York"),
  /** E.164 mobile number for text reminders, for example +15125550100. */
  phone: text("phone").unique(),
  smsEnabled: boolean("sms_enabled").notNull().default(false),
  /** When the member agreed to texts and which consent wording they saw. */
  smsConsentAt: timestamp("sms_consent_at", { mode: "date" }),
  smsConsentVersion: text("sms_consent_version"),
  /** Local time ("20:00") for the daily check-in text. */
  checkInTime: text("check_in_time").notNull().default("20:00"),
  /** Set when the member finishes (or skips) the welcome step after first sign-in. */
  onboardedAt: timestamp("onboarded_at", { mode: "date" }),
  /** Demo accounts made by /demo. Deleted after a day by the demo route. */
  isDemo: boolean("is_demo").notNull().default(false),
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
  /** The Novari type and plan preferences (timing, priorities). No health answers. */
  profile: jsonb("profile").$type<{ type: string; timeline: string; priorities: string[] }>(),
  state: text("state"),
  studio: text("studio"),
  utm: jsonb("utm").$type<Record<string, string>>(),
  createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
});

// ---------- Ask Novari (phase 4) ----------

/**
 * pgvector column without a fixed dimension, so the embedding provider can change.
 * Rows record which provider/model made them; retrieval only compares rows from the active one.
 */
export const vector = customType<{ data: number[]; driverData: string }>({
  dataType: () => "vector",
  toDriver: (v) => `[${v.join(",")}]`,
  fromDriver: (v) => JSON.parse(v as string) as number[],
});

export const libraryDocs = pgTable("library_docs", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  summary: text("summary").notNull(),
  contentHash: text("content_hash").notNull(),
  updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
});

export const libraryChunks = pgTable(
  "library_chunks",
  {
    id: serial("id").primaryKey(),
    docId: integer("doc_id").notNull().references(() => libraryDocs.id, { onDelete: "cascade" }),
    ordinal: integer("ordinal").notNull(),
    heading: text("heading").notNull(),
    content: text("content").notNull(),
    embeddingModel: text("embedding_model").notNull(),
    embedding: vector("embedding").notNull(),
  },
  (t) => [index("library_chunks_model_idx").on(t.embeddingModel)],
);

/** Fixed-window counters for anonymous chat. `key` is a salted hash of the client IP, never the IP. */
export const chatRateLimits = pgTable("chat_rate_limits", {
  key: text("key").primaryKey(),
  windowStart: timestamp("window_start", { mode: "date" }).notNull(),
  count: integer("count").notNull().default(0),
});

/** Chat history, kept only for signed-in members. */
export const chatThreads = pgTable("chat_threads", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
});

export const chatMessages = pgTable(
  "chat_messages",
  {
    id: serial("id").primaryKey(),
    threadId: text("thread_id").notNull().references(() => chatThreads.id, { onDelete: "cascade" }),
    role: text("role", { enum: ["user", "assistant"] }).notNull(),
    content: text("content").notNull(),
    citations: jsonb("citations").$type<{ slug: string; title: string; markers?: number[] }[]>(),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
  },
  (t) => [index("chat_messages_thread_idx").on(t.threadId)],
);

// ---------- tracker (phase 5) ----------

export const protocolStatus = pgEnum("protocol_status", ["active", "paused", "ended"]);
export const doseStatus = pgEnum("dose_status", ["taken", "skipped", "late"]);
export const logSource = pgEnum("log_source", ["app", "sms"]);
export const checkInKind = pgEnum("check_in_kind", ["daily", "day30"]);
export const metricType = pgEnum("metric_type", [
  "sleep_minutes", "resting_hr", "hrv", "steps", "weight", "workout_minutes", "body_fat",
]);
export const metricSource = pgEnum("metric_source", ["manual", "apple_health", "health_connect"]);

/** What a member takes. productId is null for things bought elsewhere. Novari never sets doseLabel. */
export const protocolItems = pgTable(
  "protocol_items",
  {
    id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    productId: integer("product_id").references(() => products.id, { onDelete: "set null" }),
    customName: text("custom_name"),
    /** Free text the member copies from their prescription label. */
    doseLabel: text("dose_label").notNull(),
    /** 0 = Sunday ... 6 = Saturday. */
    daysOfWeek: smallint("days_of_week").array().notNull(),
    /** Local times, "HH:MM". */
    times: text("times").array().notNull(),
    startDate: date("start_date").notNull(),
    endDate: date("end_date"),
    status: protocolStatus("status").notNull().default("active"),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
  },
  (t) => [index("protocol_items_user_idx").on(t.userId)],
);

export const doseLogs = pgTable(
  "dose_logs",
  {
    id: serial("id").primaryKey(),
    protocolItemId: text("protocol_item_id").notNull().references(() => protocolItems.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    scheduledFor: timestamp("scheduled_for", { mode: "date", withTimezone: true }).notNull(),
    takenAt: timestamp("taken_at", { mode: "date", withTimezone: true }),
    status: doseStatus("status").notNull(),
    note: text("note"),
    source: logSource("source").notNull().default("app"),
  },
  (t) => [uniqueIndex("dose_logs_slot_idx").on(t.protocolItemId, t.scheduledFor), index("dose_logs_user_idx").on(t.userId)],
);

export const checkIns = pgTable(
  "check_ins",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    /** The member's local date. */
    date: date("date").notNull(),
    kind: checkInKind("kind").notNull().default("daily"),
    energy: smallint("energy").notNull(),
    sleepQuality: smallint("sleep_quality").notNull(),
    recovery: smallint("recovery").notNull(),
    mood: smallint("mood").notNull(),
    soreness: smallint("soreness").notNull(),
    note: text("note"),
    /** Extra answers on the day-30 form. */
    extra: jsonb("extra").$type<Record<string, string>>(),
    source: logSource("source").notNull().default("app"),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("check_ins_day_idx").on(t.userId, t.date, t.kind)],
);

export const metrics = pgTable(
  "metrics",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    type: metricType("type").notNull(),
    value: doublePrecision("value").notNull(),
    unit: text("unit").notNull(),
    recordedAt: timestamp("recorded_at", { mode: "date", withTimezone: true }).notNull(),
    source: metricSource("source").notNull().default("manual"),
  },
  (t) => [uniqueIndex("metrics_idem_idx").on(t.userId, t.type, t.recordedAt, t.source)],
);

/**
 * Reminder texts we sent. slotKey makes each reminder send once; `refs` lets an inbound reply
 * ("1", "2", "4 3 5 4 2") be matched to the reminder it answers. Bodies never name products.
 */
export const smsReminders = pgTable(
  "sms_reminders",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    kind: text("kind", { enum: ["dose", "check_in"] }).notNull(),
    slotKey: text("slot_key").notNull(),
    refs: jsonb("refs").$type<{ protocolItemId: string; scheduledFor: string }[]>().notNull().default([]),
    providerMessageId: text("provider_message_id"),
    sentAt: timestamp("sent_at", { mode: "date", withTimezone: true }).notNull().defaultNow(),
    answeredAt: timestamp("answered_at", { mode: "date", withTimezone: true }),
  },
  (t) => [uniqueIndex("sms_reminders_slot_idx").on(t.userId, t.slotKey)],
);

/**
 * Every text sent to or received from a member, for the in-app conversation view.
 * Outbound bodies never name products; inbound bodies are whatever the member typed.
 */
export const smsMessages = pgTable(
  "sms_messages",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    direction: text("direction", { enum: ["in", "out"] }).notNull(),
    body: text("body").notNull(),
    createdAt: timestamp("created_at", { mode: "date", withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("sms_messages_user_idx").on(t.userId, t.createdAt)],
);
