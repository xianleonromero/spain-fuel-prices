import { parseArgs } from "node:util";
import { pool } from "../src/lib/db.ts";
import { backfillDay } from "../src/lib/ingest.ts";
import { fetchFromMinistry } from "../src/lib/ministry.ts";
import { addDays, todayInSpain } from "../src/lib/series.ts";

const { values } = parseArgs({ options: { days: { type: "string", default: "30" } } });
const days = Number(values.days);

if (!Number.isInteger(days) || days < 1 || days > 365) {
  console.error("--days must be a whole number between 1 and 365");
  process.exit(1);
}

// Worked out once: if the script runs past midnight, the days it still has to do don't move.
const today = todayInSpain();

try {
  // From the oldest day to yesterday, so each day is compared with the one before it.
  for (let offset = days; offset >= 1; offset--) {
    const day = addDays(today, -offset);
    const [year, month, dayOfMonth] = day.split("-");

    const response = await fetchFromMinistry(`/EstacionesTerrestresHist/${dayOfMonth}-${month}-${year}`);
    const changes = await backfillDay(response, day);
    console.log(`${day}: ${changes} price changes`);
  }
} finally {
  await pool.end();
}