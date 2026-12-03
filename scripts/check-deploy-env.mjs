// Fails a deploy early, with a readable message, when required settings are missing.
const missing = ["DATABASE_URL", "AUTH_SECRET"].filter((k) => !process.env[k]);
if (missing.length) {
  console.error(`\nMissing environment variables: ${missing.join(", ")}.\nSee docs/deploy-vercel.md (add a Postgres database under Storage, then set AUTH_SECRET).\n`);
  process.exit(1);
}
