import { pool } from "../src/lib/db.ts";
import { ingest } from "../src/lib/ingest.ts";
import { fetchFromMinistry } from "../src/lib/ministry.ts";

// The prices are already saved at this point, so a failure here is only a warning.
async function refreshWebsite() {
  const url = process.env.REVALIDATE_URL;
  const secret = process.env.REVALIDATE_SECRET;
  if (!url || !secret) return;

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${secret}` },
      signal: AbortSignal.timeout(10_000),
    });
    console.log(response.ok ? "Website cache refreshed" : `Website refresh failed: HTTP ${response.status}`);
  } catch (error) {
    console.warn("Website refresh failed:", error instanceof Error ? error.message : error);
  }
}

try {
  const result = await ingest(() => fetchFromMinistry("/EstacionesTerrestres/"));
  console.log(`Saved ${result.stations} stations, ${result.changes} price changes`);
  await refreshWebsite();
} finally {
  await pool.end();
}