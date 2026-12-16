import { defineConfig, devices } from "@playwright/test";
import { TEST_DATABASE_URL } from "./tests/integration/database.ts";

const PORT = 3100;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: "es-ES",
    timezoneId: "Europe/Madrid",
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  // The tests run against the real production build, with the fixture loaded in the test database.
  webServer: {
    command: `npm run db:migrate && npm run seed && npm run build && npm run start -- -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    env: { DATABASE_URL: TEST_DATABASE_URL, REVALIDATE_SECRET: "e2e-secret" },
    timeout: 180_000,
    stdout: "pipe",
  },
});