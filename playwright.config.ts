import { defineConfig, devices } from "@playwright/test";
import { config as loadEnv } from "dotenv";

loadEnv({ path: ".env", quiet: true });

const PORT = 3100;
const baseURL = `http://localhost:${PORT}`;

/** The e2e server always runs against TEST_DATABASE_URL, which prepare-db.ts wipes and reseeds. */
const testEnv = {
  DATABASE_URL: process.env.TEST_DATABASE_URL ?? "postgres://facet:facet@localhost:5437/facet_test",
  AUTH_SECRET: process.env.AUTH_SECRET || "e2e-only-secret-not-for-production-use-0000",
  AUTH_TRUST_HOST: "true",
  NEXT_PUBLIC_APP_URL: baseURL,
  STORAGE_DRIVER: "local",
  STORAGE_LOCAL_DIR: ".data/e2e-uploads",
  EMBED_ALLOWED_ORIGINS: "*",
  SEED_ADMIN_EMAIL: "admin@example.com",
  SEED_ADMIN_PASSWORD: "configurator-demo",
  NEXT_DIST_DIR: ".next-e2e",
};

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL,
    trace: "retain-on-failure",
    launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] },
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    // Builds into .next-e2e (NEXT_DIST_DIR) so a dev server on .next keeps working meanwhile.
    command: `npm run build && npx tsx tests/e2e/prepare-db.ts && npx next start -p ${PORT}`,
    url: baseURL,
    timeout: 300_000,
    reuseExistingServer: false,
    env: testEnv,
    stdout: "pipe",
  },
});
