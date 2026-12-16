import { expect, test } from "@playwright/test";
import { Pool } from "pg";
import { TEST_DATABASE_URL } from "../integration/database.ts";

test("shows the new prices after an ingest without reloading the page", async ({ page, request }) => {
  // The page checks for new data every 15 seconds, so this test needs more time than the rest.
  test.slow();

  await page.goto("/gasolinera/546?combustible=gasolina-95");
  const price = page.locator("dl > div").filter({ hasText: "Gasolina 95 E5" });
  await expect(price).toContainText("1,269");
  // If the whole page reloaded, this mark would disappear.
  await page.evaluate(() => document.body.setAttribute("data-not-reloaded", ""));

  // Simulates an ingest: a new price, a new finished run and the call to /api/revalidate.
  const pool = new Pool({ connectionString: TEST_DATABASE_URL });
  try {
    await pool.query("UPDATE current_prices SET price = 1.199 WHERE station_id = '546' AND fuel = 'gasolina-95'");
    await pool.query(
      "INSERT INTO ingest_runs (started_at, finished_at, stations, changes, status) VALUES (now(), now(), 21, 1, 'ok')",
    );
  } finally {
    await pool.end();
  }
  // Same secret as in playwright.config.ts.
  const response = await request.post("/api/revalidate", { headers: { Authorization: "Bearer e2e-secret" } });
  expect(response.ok()).toBe(true);

  await expect(price).toContainText("1,199", { timeout: 25_000 });
  await expect(page.locator("body")).toHaveAttribute("data-not-reloaded", "");
});