# Deploying to Vercel

## Wireframe (no database, no settings)

Import the repo in Vercel and deploy. Nothing else is needed.

With no `DATABASE_URL`, the site runs in **wireframe mode** on an in-memory Postgres (PGlite) that loads the catalog and the Ask Novari library on start-up:

- every page works, including the quiz, chat, sign-in and the member app;
- `/demo` is on: tap "Open the demo" to explore the member app as Alex, with six weeks of sample data;
- sign-in links are printed in the Vercel function logs instead of emailed;
- no `AUTH_SECRET` is needed (a fixed one is used, which is fine because nothing is stored for real).

**What resets:** anything entered on the site (demo accounts, check-ins, quiz saves) lives in the server's memory. It disappears when Vercel restarts the function, and two server instances don't share it. If the demo suddenly asks you to sign in, open `/demo` again.

## Real database (later)

1. **Database.** In the Vercel project, open **Storage → Create Database → Neon (Postgres)** and connect it to the project for all environments. This sets `DATABASE_URL`. Neon supports the `vector` extension that Ask Novari uses; the migrations enable it.
2. **Environment variables** (Settings → Environment Variables):

   | Name | Value |
   | --- | --- |
   | `AUTH_SECRET` | A random string. Generate one with `openssl rand -base64 32`. |
   | `DEMO_MODE` | `1` to turn on `/demo` |
   | `ALLOW_CONSOLE_EMAIL` | `1` until an email server is set up. Sign-in links are printed in the Vercel function logs instead of emailed. |
   | `INTAKE_BASE_URL` | Your intake URL, or leave unset to show the placeholder |

   Leave `REMINDER_PROVIDER` unset (texts are simulated in the Texts tab). `ANTHROPIC_API_KEY` is optional; without it, Ask Novari uses the mock model.
3. **Redeploy.** Vercel runs `npm run vercel-build`, which:
   - checks that `AUTH_SECRET` is set (only when `DATABASE_URL` is set);
   - applies the database migrations;
   - loads the catalog from `data/catalog.seed.json`, **only if the database is empty** (later deploys never touch members' data; to change prices run `npm run db:seed` yourself);
   - loads the Ask Novari library;
   - builds the site.
4. **Try it.** Open `/demo` and tap "Open the demo".

## Later

- **Email.** Set `EMAIL_SERVER` and `EMAIL_FROM`, then remove `ALLOW_CONSOLE_EMAIL`.
- **Text reminders.** Follow `docs/sms-reminders.md`. The reminder job needs to run every 5 minutes; Vercel's Hobby plan only allows daily cron jobs, so use Vercel Pro or an outside scheduler.
- **Supplier costs** are never deployed: `data/costs.json` is gitignored, so hosted builds have no cost data.
