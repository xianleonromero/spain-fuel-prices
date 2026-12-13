import { pool } from "../src/lib/db.ts";
import { ingest } from "../src/lib/ingest.ts";
import { fetchFromMinistry } from "../src/lib/ministry.ts";

try {
  const result = await ingest(() => fetchFromMinistry("/EstacionesTerrestres/"));
  console.log(`Saved ${result.stations} stations`);
} finally {
  await pool.end();
}