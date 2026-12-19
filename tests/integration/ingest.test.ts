import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { pool } from "../../src/lib/db.ts";
import { ingest, prepareStations } from "../../src/lib/ingest.ts";
import type { ApiResponse } from "../../src/lib/ministry.ts";
import { parseApiDate } from "../../src/lib/parse.ts";
import history from "../fixtures/history.json";
import stations from "../fixtures/stations.json";

const yesterday: ApiResponse = history;
const today: ApiResponse = stations;

async function count(table: string) {
  const { rows } = await pool.query<{ count: string }>(`SELECT count(*) FROM ${table}`);
  return Number(rows[0].count);
}

function pricesByKey(response: ApiResponse) {
  const prices = new Map<string, number>();
  for (const station of prepareStations(response)) {
    for (const { fuel, price } of station.prices) {
      prices.set(`${station.id}/${fuel}`, price);
    }
  }
  return prices;
}

beforeEach(async () => {
  await pool.query(
    "TRUNCATE ingest_runs, price_history, current_prices, stations, municipalities, provinces RESTART IDENTITY",
  );
});

afterAll(async () => {
  await pool.end();
});

describe("ingest", () => {
  it("saves stations, current prices and the first history rows", async () => {
    const result = await ingest(async () => today);
    const prices = pricesByKey(today).size;

    expect(result).toEqual({ stations: prepareStations(today).length, changes: prices });
    expect(await count("stations")).toBe(prepareStations(today).length);
    expect(await count("current_prices")).toBe(prices);
    expect(await count("price_history")).toBe(prices);
  });

  it("adds nothing to the history when the same data comes again", async () => {
    await ingest(async () => today);
    const second = await ingest(async () => today);

    expect(second.changes).toBe(0);
  });

  it("only stores the prices that changed since the previous day", async () => {
    await ingest(async () => yesterday);
    const rowsBefore = await count("price_history");

    const result = await ingest(async () => today);

    const previous = pricesByKey(yesterday);
    const changed = [...pricesByKey(today)].filter(([key, price]) => previous.get(key) !== price);
    expect(result.changes).toBe(changed.length);
    expect(await count("price_history")).toBe(rowsBefore + changed.length);
  });

  it("dates the current prices with the time of the Ministry's list", async () => {
    // The fixture's Fecha is "13/12/2026 22:06:24", Spanish time (UTC+1 in December).
    await ingest(async () => today);

    const { rows } = await pool.query("SELECT DISTINCT updated_at FROM current_prices");
    expect(rows).toEqual([{ updated_at: new Date("2026-12-13T21:06:24Z") }]);
  });

  it("records each run, including the failed ones", async () => {
    await ingest(async () => today);
    await expect(
      ingest(async () => {
        throw new Error("API down");
      }),
    ).rejects.toThrow("API down");

    const { rows } = await pool.query("SELECT status, error FROM ingest_runs ORDER BY id");
    expect(rows).toEqual([
      { status: "ok", error: null },
      { status: "error", error: "Error: API down" },
    ]);
  });

  it("deletes old history but keeps the last price before the cutoff", async () => {
    await ingest(async () => today);
    const stationId = prepareStations(today)[0].id;
    const day = parseApiDate(today.Fecha);

    await pool.query(
      `INSERT INTO price_history (station_id, fuel, price, valid_from) VALUES
         ($1, 'gasoleo-a', 1.400, $2::date - 400),
         ($1, 'gasoleo-a', 1.450, $2::date - 380)`,
      [stationId, day],
    );
    await ingest(async () => today);

    const { rows } = await pool.query(
      `SELECT price FROM price_history
       WHERE station_id = $1 AND fuel = 'gasoleo-a' AND valid_from < $2::date - 365`,
      [stationId, day],
    );
    expect(rows).toEqual([{ price: "1.450" }]);
  });
});