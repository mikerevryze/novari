import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  use: { baseURL: "http://localhost:3100", viewport: { width: 390, height: 844 }, trace: "off" },
  // Clear the runtime route cache so tests never see pages cached by an older build.
  webServer: { command: "rm -rf .next/server/route-cache && npm run start -- -p 3100", port: 3100, reuseExistingServer: false, timeout: 120_000, env: { ALLOW_CONSOLE_EMAIL: "1", CHAT_MODEL: "mock", CHAT_ANON_LIMIT: "10", REMINDER_PROVIDER: "console", CRON_SECRET: "e2e-cron-secret", SMS_WEBHOOK_SECRET: "e2e-webhook-secret", DEMO_MODE: "1" } },
});
