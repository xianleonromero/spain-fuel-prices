import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { pool } from "../../src/lib/db.ts";
import { formatPlaceName } from "../../src/lib/format.ts";
import { ingest, prepareStations } from "../../src/lib/ingest.ts";
import type { ApiResponse } from "../../src/lib/ministry.ts";
import { getCheapestStations, getMunicipality } from "../../src/lib/queries.ts";
import stations from "../fixtures/stations.json";

const today: ApiResponse = stations;

// We take the municipality and fuel from the fixture, so the tests don't depend on which towns it has.
const station = prepareStations(today).find((s) => s.prices.length > 0);
if (!station) throw new Error("The fixture has no station with prices");
const raw = today.ListaEESSPrecio.find((s) => s.IDEESS === station.id);
const fuel = station.prices[0].fuel;

beforeAll(async () => {
  await pool.query(
    "TRUNCATE ingest_runs, price_history, current_prices, stations, municipalities, provinces RESTART IDENTITY",
  );
  await ingest(async () => today);
});

afterAll(async () => {
  await pool.end();
});

describe("getCheapestStations", () => {
  it("sorts the stations from cheapest to most expensive", async () => {
    const { stations } = await getCheapestStations(station.municipalityId, fuel);
    const prices = stations.map((s) => s.price);

    expect(prices.length).toBeGreaterThan(0);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });

  it("compares each price with the municipality average", async () => {
    const { stations, average } = await getCheapestStations(station.municipalityId, fuel);

    for (const s of stations) {
      expect(s.difference).toBeCloseTo(s.price - (average ?? 0), 2);
    }
  });

  it("returns nothing for a municipality without stations", async () => {
    expect(await getCheapestStations("999999", fuel)).toEqual({
      stations: [],
      average: null,
      total: 0,
    });
  });
});

describe("getMunicipality", () => {
  it("includes the province with a readable name", async () => {
    expect(await getMunicipality(station.municipalityId)).toEqual({
      id: station.municipalityId,
      name: raw?.Municipio,
      provinceId: raw?.IDProvincia,
      province: formatPlaceName(raw?.Provincia ?? ""),
    });
  });
});