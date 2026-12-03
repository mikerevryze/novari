import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  use: { baseURL: "http://localhost:3100", viewport: { width: 390, height: 844 }, trace: "off" },
  webServer: { command: "npm run start -- -p 3100", port: 3100, reuseExistingServer: true, timeout: 120_000 },
});
