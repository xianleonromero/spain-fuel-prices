import { execFileSync } from "node:child_process";
import { TEST_DATABASE_URL } from "./database.ts";

// Runs the real migration script against the test database before any test.
export default function setup() {
  execFileSync("node", ["scripts/migrate.ts"], {
    stdio: "inherit",
    env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL },
  });
}