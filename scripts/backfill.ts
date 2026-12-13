import { parseArgs } from "node:util";
import { pool } from "../src/lib/db.ts";
import { backfillDay } from "../src/lib/ingest.ts";
import { fetchFromMinistry } from "../src/lib/ministry.ts";

const { values } = parseArgs({ options: { days: { type: "string", default: "30" } } });
const days = Number(values.days);

if (!Number.isInteger(days) || days < 1 || days > 365) {
  console.error("--days must be a whole number between 1 and 365");
  process.exit(1);
}

function pad(value: number) {
  return String(value).padStart(2, "0");
}

try {
  // From the oldest day to yesterday, so each day is compared with the one before it.
  for (let offset = days; offset >= 1; offset--) {
    const date = new Date();
    date.setDate(date.getDate() - offset);

    const day = pad(date.getDate());
    const month = pad(date.getMonth() + 1);
    const year = date.getFullYear();

    const response = await fetchFromMinistry(`/EstacionesTerrestresHist/${day}-${month}-${year}`);
    const changes = await backfillDay(response, `${year}-${month}-${day}`);
    console.log(`${year}-${month}-${day}: ${changes} price changes`);
  }
} finally {
  await pool.end();
}