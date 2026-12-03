# novari

Direct-to-consumer telehealth site: catalog, education chat, quiz, and member tracker. Intake, prescription, payment, and fulfillment happen on the telehealth platform's hosted pages. Novari never collects card data or stores intake answers.

## Stack

Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · Postgres + Drizzle + pgvector · Auth.js magic link · Anthropic SDK · Recharts (phase 5) · Vitest · Playwright

## Setup

```bash
npm install
cp .env.example .env.local   # fill in values (DATABASE_URL at minimum)
npm run db:migrate           # create tables
npm run db:seed              # load the catalog from data/catalog.seed.json
npm run library:ingest       # chunk + embed content/library for Ask Novari
npm run dev                  # http://localhost:3000
```

Postgres 16 with the pgvector extension is expected. The chat migration runs `CREATE EXTENSION IF NOT EXISTS vector`, so the database user needs permission to create it (or create it once as a superuser).

## Deploying

See `docs/deploy-vercel.md`. With no env vars at all, the site deploys as a working wireframe on an in-memory database (data resets on restart; `/demo` is on). Add `DATABASE_URL` and `AUTH_SECRET` when it's time for real data: `npm run vercel-build` then migrates, seeds an empty database and builds.

Locally, `npm run dev` without `DATABASE_URL` runs the same wireframe mode, with no Postgres install needed.

## Env vars

See `.env.example` for comments on each: `DATABASE_URL`, `AUTH_SECRET`, `EMAIL_SERVER`, `EMAIL_FROM`, `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL`, `CHAT_MODEL`, `EMBEDDING_PROVIDER`, `VOYAGE_API_KEY`, `RETRIEVAL_MIN_SCORE`, `CHAT_ANON_LIMIT`, `INTAKE_BASE_URL`.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` / `build` / `start` | Next.js |
| `npm test` | Vitest unit tests, including the compliance scan |
| `npm run test:e2e` | Playwright at 390px (starts `next start` on port 3100 with a cleared route cache; build and seed first) |
| `npm run typecheck` | Generates route types and runs `tsc` |
| `npm run db:generate` / `db:migrate` | Drizzle migrations |
| `npm run catalog:import` | Re-parses the supplier sheets into `data/catalog.seed.json` + `data/costs.json` |
| `npm run db:seed` | Replaces all catalog rows in Postgres with the seed (and costs, if present) |
| `npm run library:ingest` | Chunks and embeds changed docs in `content/library` (`-- --all` re-embeds everything) |
| `npm run chat:eval` | Runs the 20-question chat eval against the configured model (`-- --only a01,r01` for a subset) |

## Catalog data

| File | In git? | Contents |
|---|---|---|
| `data/catalog.seed.json` | Yes | Categories, products, variants, retail prices, lab panels. No costs. |
| `data/costs.json` | **No** | Wholesale costs per variant and lab, plus supplier B's alternate offers. |
| `data/raw/*.json`, `data/*.xlsx` | **No** | Raw supplier sheets (contain costs and margins). |
| `scripts/catalog-map.ts` | Yes | Which sheet rows become which product, category, form and variants. |

Keep `data/costs.json` out of git. Copy it to the server that runs `db:seed` if you want costs in the database; the site works without it.

**Change a price:** edit `price` (in cents) on the variant or lab panel in `data/catalog.seed.json`, then run `npm run db:seed`. `null` shows as `[PRICE]`.

**Re-import after the sheets change:** export both Google Sheets as `data/supplier-a.xlsx` and `data/supplier-b.xlsx` (or refresh `data/raw/*.json`), run `npm run catalog:import`, read the summary (every skipped row is listed with a reason), then `npm run db:seed`. Re-importing overwrites hand-edited prices, so re-apply them or edit the map instead.

**Add a product the map doesn't know:** the import summary lists it under "no catalog map entry". Add an entry to `PRODUCT_RULES` in `scripts/catalog-map.ts`.

## Attribution and the Start button

- `/s/[code]` stores a studio code (30 days) and UTM params in first-party cookies, then redirects home.
- Any landing URL with `utm_*` params stores them too (`proxy.ts`).
- Every Start button links to `/intake`, which re-checks state availability on the server and redirects to `INTAKE_BASE_URL` with `sku`, `variant`, `state`, `studio` and UTM params. Swap the link-out for an API integration by implementing `IntakeProvider` in `lib/intake/index.ts`.

## Quiz

- 13 to 14 quick screens (`lib/quiz/questions.ts`): state, age, sex, up to 3 goals, which goal matters most (only with 2+ goals), what gets in the way, training, sleep, stress, forms they're open to, recent labs, what they've tried, what matters in a plan, and timing. Multi-select screens have a Continue button; single-choice answers advance on tap. Answers stay in the tab's sessionStorage until the end, so a refresh keeps progress. No medical history, conditions or medications.
- **Novari type** (`lib/quiz/type.ts`): an adjective from lifestyle answers plus a noun from the top goal ("The Wired Night Owl"), shown on a card after a short reveal. People can send it to friends (share sheet, text, or copied link) to `/quiz/type/[slug]`, which shows only the type and an invite to take the quiz, never answers or products. Each type page has its own social image.
- Scoring is deterministic and lives in `lib/quiz/rules.ts`: candidate products per goal, form filters, sex-specific options, and named score modifiers. `lib/quiz/score.ts` applies them. To change what the quiz shows, edit `rules.ts`; `tests/unit/quiz.test.ts` checks every slug exists and every constraint holds for all goals, sexes, form choices and states.
- After the last question the visitor can save results with their email and mobile number (or skip). The number is saved with SMS consent (the consent text sits under the field); text reminders stay off until they turn them on in the app. Saving recomputes results on the server, creates the account, stores **only goal tags, the result list, the type, timing and plan priorities** (plus state and studio/UTM attribution) in `quiz_results`, and sends an Auth.js magic link. Opening the link signs them in and shows their saved results on any device.
- Without `EMAIL_SERVER`, magic links are printed to the server console in development (`ALLOW_CONSOLE_EMAIL=1` allows it for a local production build).

## Ask Novari (chat)

`/learn` is the chat, laid out like familiar AI chat apps: a centered composer with starter questions, then a single column with answers as plain text, numbered citation pills, product option cards, Stop while streaming, and Copy. `/learn/[slug]` renders each library doc as a static article.

- **Library.** Markdown files in `content/library` with frontmatter (`title`, `slug`, `summary`, `metaTitle`, `metaDescription`, `status`). `metaTitle`/`metaDescription` are goal-level copy: no compound names (the compliance test enforces it). The 5 shipped docs are `status: placeholder` drafts pending clinical review. To add a doc, drop in a file and run `npm run library:ingest`.
- **Retrieval.** Each doc is split into an overview chunk plus one chunk per `##` section, embedded, and stored in `library_chunks` (pgvector). Retrieval returns the top 4 chunks above a similarity floor; if none pass, the answer says the library doesn't cover it.
- **Embeddings are swappable.** `EMBEDDING_PROVIDER=local` (default) is an offline hashing embedder, fine for development and keyword-level questions. `EMBEDDING_PROVIDER=voyage` + `VOYAGE_API_KEY` uses Voyage AI. Each chunk stores the provider id, so after switching run `npm run library:ingest -- --all`. Other vendors: add a class implementing `EmbeddingProvider` in `lib/chat/embeddings/`.
- **Model.** With `ANTHROPIC_API_KEY` set, answers come from Claude (`ANTHROPIC_MODEL`, default `claude-sonnet-5-5`) via the Anthropic SDK: streaming, a manual tool loop over `searchCatalog` and `getProduct`, and server-side refusal fallback. Without a key, a mock model quotes the top passages and calls the catalog tool, so the whole flow works offline. Answers are marked "Demo answer" while the mock is active.
- **Safety runs before the model** (`lib/chat/safety.ts`), with the same result for the mock and Claude: emergencies, self-harm and serious reactions get only the 911 / 988 / doctor message; requests to get medication outside a prescription get a fixed decline; dosing, "is it right for me" and diagnosis questions get general research plus "your provider sets this" and an intake link (the product's intake when opened from a product page, otherwise the quiz). The system prompt (`lib/chat/prompt.ts`) repeats every rule for Claude.
- **Product links and quiz results.** Answers link every product they name to its shop page (rule 11 in the prompt; urls come only from the catalog tools or context). If the visitor has taken the quiz, the chat sees their type, goals and matches: a member's latest saved result, or a quiz finished in this tab (the browser sends the answers, the server recomputes the results, and nothing is stored). "What did my quiz say?" appears as a starter, and quiz questions show the matches as option cards.
- **Limits and history.** Visitors who aren't signed in get `CHAT_ANON_LIMIT` questions an hour (keyed by a salted hash of the IP; raw IPs are never stored) and nothing is saved. Signed-in members' threads are saved in `chat_threads` / `chat_messages` and restored on `/learn`.
- **Eval.** `evals/chat-eval.json` has 10 questions that must be answered with a citation and 10 that must be redirected, declined, or treated as emergencies. `npm run chat:eval` grades the configured model (no banned words, no dose amounts, right citations or notices). Unit tests run the safety routing for all 20 offline. With Claude connected, a full run is about 20 API calls.

## Member tracker

Signed-in members (magic link at `/signin`) get `/app`:

- **Today**: day N of the 30-day cycle (counted from the earliest active start date), today's doses with one-tap Log/Skip, and a 15-second check-in. A dose logged more than 2 hours after its time is marked late.
- **Protocol**: add catalog products or custom items. The dose field is "As written on your prescription"; novari never suggests a dose.
- **Log**: everything logged, plus manual measurements.
- **Insights**: 30/60/90-day charts of check-in scores and measurements with start/stop markers, and a before/after card labeled as the member's own data, not evidence of effect.
- **30-day check-in** (`/app/check-in`) and a printable **summary** (`/app/summary`, "Save as PDF" uses the browser print dialog).
- **Settings**: profile, time zone, text reminders, CSV export (`/api/export`), and account deletion.

**Texts.** Members add a mobile number (consent wording shown beside it, time and version saved) and get dose and check-in reminders. They reply `1`/`2` or five numbers and the log updates. Setup, privacy and the GHL steps: `docs/sms-reminders.md`. Until GHL is connected, `REMINDER_PROVIDER=console` prints texts to the server log.

**Welcome step.** On first sign-in, members land on `/app/welcome` to add their name, state, time zone and mobile number (the text consent sits beside the number), then add their protocol.

**Texts tab.** `/app/texts` shows the text conversation. While `REMINDER_PROVIDER=console` (or for demo accounts) it doubles as a simulator: "Text me a dose reminder" sends one now, and the reply box acts as the member's phone.

**Demo.** With `DEMO_MODE=1`, `/demo` creates a throwaway member (Alex) with about six weeks of sample doses, check-ins, measurements and texts, signs them in, and deletes demo accounts after a day. Turn it off for a real launch.

**Health sync.** `POST /api/metrics/batch` takes up to 500 records, idempotent on (user, type, recordedAt, source), with a session cookie or `Authorization: Bearer <session token>`. Spec for the future app: `docs/mobile-sync.md`.

## Cost data safety

`lib/catalog/repo.ts` selects public columns explicitly and returns the types in `lib/catalog/public.ts`, which have no cost fields. `tests/unit/no-cost-leak.test.ts` fails if a cost field name appears in pages, components, the committed seed, client bundles or prerendered pages (run `npm run build` first to include the last two). The Playwright suite also checks live HTML and RSC payloads.

## Brand system

Tokens live in `app/globals.css` (`@theme`). Tailwind's default palette is removed, so only the 8 brand colors exist: `midnight`, `dawn`, `mist`, `paper`, `tide`, `slate`, `flare`, `line`. Fonts: `font-heading` (Sora), `font-sans` (Inter), `font-mono` (IBM Plex Mono); the `label` utility gives uppercase mono labels at +10% tracking. Use `variant="primary"` (Dawn) on at most one button per screen.

## Compliance

`lib/compliance.ts` holds the banned-word list, compound names, and standard disclaimers. `tests/unit/compliance.test.ts` scans `app/`, `components/`, `lib/copy/` and `content/` for banned terms, and the home page, root metadata and `app/start/` for compound names. Mandated disclaimer text is exempt only when it matches a `DISCLAIMERS` constant exactly, so import the constant rather than retyping it.

## Design system

- **Colors** (`app/globals.css`): navy `midnight`, amber `dawn`, plus warm panel tones `cream` (page background), `sand`, `clay` and `teal`. Each home goal has its own color world (`lib/design/worlds.ts`): Recovery clay, Sleep navy, Energy sand, Longevity teal. Product image areas use a tone per catalog category.
- **Layout**: `shell` is the page container (up to 1360px). Panels use `rounded-panel` (32px); cards `rounded-card` (20px) with the `lift` hover.
- **Buttons** (`components/Button.tsx`): pill shaped. `primary` is amber, one per screen; `glass` is the secondary on dark or photo panels. `arrow` adds the hover nudge.
- **Motion**: Framer Motion (`motion` package) through `MotionProvider` (loads only DOM animation features; reduced motion turns off movement). `Reveal`/`RevealItem` fade and rise content on scroll. The header takes the color of the section under it: sections opt in with `data-header="dark" | "cream" | "sand" | "clay" | "teal"`.
- **Art**: `<Art slot="...">` renders a named slot from `public/art/manifest.json` with next/image (lazy by default). See `docs/art-slots.md` for every slot, its size and the shot to source.
- **Support contact**: `NOVARI_SUPPORT_EMAIL` and `NOVARI_SUPPORT_PHONE` (read at build). Empty values are hidden in the footer; the FAQ uses them when set.
- **Home page compliance**: the home page is a goal surface, so its carousels show real catalog options grouped by form and category (price, availability, link) and never print compound names. Full names are on /shop.
