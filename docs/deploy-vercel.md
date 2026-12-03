# Deploying the mock-up to Vercel

The catalog pages are built from Postgres, so the site needs a database before it can build.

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
   - checks that `DATABASE_URL` and `AUTH_SECRET` are set;
   - applies the database migrations;
   - loads the catalog from `data/catalog.seed.json`, **only if the database is empty** (later deploys never touch members' data; to change prices run `npm run db:seed` yourself);
   - loads the Ask Novari library;
   - builds the site.
4. **Try it.** Open `/demo` and tap "Open the demo".

## Later

- **Email.** Set `EMAIL_SERVER` and `EMAIL_FROM`, then remove `ALLOW_CONSOLE_EMAIL`.
- **Text reminders.** Follow `docs/sms-reminders.md`. The reminder job needs to run every 5 minutes; Vercel's Hobby plan only allows daily cron jobs, so use Vercel Pro or an outside scheduler.
- **Supplier costs** are never deployed: `data/costs.json` is gitignored, so hosted builds have no cost data.
