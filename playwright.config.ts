import { defineConfig } from "@playwright/test";
import { E2E_OWNER } from "./e2e/owner";

// End-to-end checks in a real browser (`npm run test:e2e`). The unit tests
// run under Vitest instead (vitest.config.ts); nothing in e2e/ is picked up
// by it.
//
// The suite starts its own dev server (e2e/start-server.mjs) on a throwaway
// database, so stop any `npm run dev` first: Next allows one dev server per
// project folder.
const PORT = 3100;

export default defineConfig({
  testDir: "e2e",
  // The dev server compiles each page on its first visit.
  timeout: 5 * 60_000,
  // One dev server serves them all. demos.spec.ts runs its tests in parallel;
  // owner-invitation.spec.ts runs in order on one worker (shared invitation).
  workers: 3,
  reporter: "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    browserName: "chromium",
    // Only needed when the installed browser doesn't match this Playwright
    // version; otherwise run `npx playwright install chromium` once.
    launchOptions: process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  },
  webServer: {
    command: "node e2e/start-server.mjs",
    url: `http://localhost:${PORT}/api/health`,
    timeout: 5 * 60_000,
    reuseExistingServer: false,
    stdout: "ignore",
    env: {
      E2E_PORT: String(PORT),
      DATABASE_URL: "file:./e2e.db",
      JWT_SECRET: "e2e-only-jwt-secret-not-used-anywhere-else",
      INSTANCE_MODE: "couple",
      APP_URL: `http://localhost:${PORT}`,
      OWNER_PHONE: E2E_OWNER.phone,
      OWNER_PASSWORD: E2E_OWNER.password,
      OWNER_NAME: "E2E",
      // Set but empty, so the owner's own .env can't fill them in: no test
      // run should send analytics or reach their WhatsApp, mail or storage.
      POSTHOG_KEY: "",
      NEXT_PUBLIC_POSTHOG_KEY: "",
      EVOLUTION_API_URL: "",
      EVOLUTION_API_KEY: "",
      META_WHATSAPP_PHONE_NUMBER_ID: "",
      META_WHATSAPP_ACCESS_TOKEN: "",
      SMTP_HOST: "",
      SMTP_USER: "",
      SMTP_PASSWORD: "",
      S3_ENDPOINT: "",
      S3_BUCKET_NAME: "",
      S3_ACCESS_KEY_ID: "",
      S3_SECRET_ACCESS_KEY: "",
    },
  },
});
