import { defineConfig } from "vitest/config";
import { TEST_DATABASE_URL } from "./tests/integration/database.ts";

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: "unit",
          include: ["tests/unit/**/*.test.ts"],
        },
      },
      {
        test: {
          name: "integration",
          include: ["tests/integration/**/*.test.ts"],
          globalSetup: ["tests/integration/setup.ts"],
          env: { DATABASE_URL: TEST_DATABASE_URL },
          // Every file uses the same database, so they can't run at the same time.
          fileParallelism: false,
        },
      },
    ],
  },
});