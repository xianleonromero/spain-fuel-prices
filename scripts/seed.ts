import { pool } from "../src/lib/db.ts";
import { backfillDay, ingest } from "../src/lib/ingest.ts";
import type { ApiResponse } from "../src/lib/ministry.ts";
import { parseApiDate } from "../src/lib/parse.ts";
import history from "../tests/fixtures/history.json" with { type: "json" };
import stations from "../tests/fixtures/stations.json" with { type: "json" };

// Loads the saved API answers, so the end-to-end tests always see the same stations and prices.
// It empties the tables first, so it refuses to run on anything but a test database.
const database = new URL(process.env.DATABASE_URL ?? "postgres://localhost").pathname.slice(1);
if (!database.endsWith("_test")) {
  throw new Error(`The seed only runs on a test database (name ending in _test), not on "${database}"`);
}

const yesterday: ApiResponse = history;
const today: ApiResponse = stations;

try {
  await pool.query(
    "TRUNCATE ingest_runs, price_history, current_prices, stations, municipalities, provinces RESTART IDENTITY",
  );
  await backfillDay(yesterday, parseApiDate(yesterday.Fecha));
  const result = await ingest(async () => today);
  console.log(`Seeded ${database} with ${result.stations} stations`);
} finally {
  await pool.end();
}