import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { pool } from "../../src/lib/db.ts";
import { formatPlaceName } from "../../src/lib/format.ts";
import { ingest, prepareStations } from "../../src/lib/ingest.ts";
import type { ApiResponse } from "../../src/lib/ministry.ts";
import { getCheapestStations, getMunicipality, getPriceHistory, getStation, getNearbyStations, NEARBY_RADIUS_KM, getLastIngest } from "../../src/lib/queries.ts";
import stations from "../fixtures/stations.json";
import { parseApiDate } from "../../src/lib/parse.ts";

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

describe("getStation", () => {
  it("returns the station with its current prices", async () => {
    const details = await getStation(station.id);

    expect(details?.brand).toBe(station.brand);
    expect(details?.prices).toEqual(expect.arrayContaining(station.prices));
  });

  it("returns null for an unknown station", async () => {
    expect(await getStation("99999999")).toBeNull();
  });
});

describe("getPriceHistory", () => {
  it("starts with the last change before the period, so the first day has a price", async () => {
    await pool.query(
      `INSERT INTO price_history (station_id, fuel, price, valid_from) VALUES
         ($1, $2, 1.900, '2020-01-01'),
         ($1, $2, 1.950, '2020-06-01')`,
      [station.id, fuel],
    );

    const history = await getPriceHistory(station.id, fuel, "2021-01-01");

    expect(history[0]).toEqual({ date: "2020-06-01", price: 1.95 });
    expect(history.at(-1)?.date).toBe(parseApiDate(today.Fecha));
  });
});

describe("getNearbyStations", () => {
  it("finds the station at the centre and keeps everything within the radius", async () => {
    const { stations } = await getNearbyStations(station, fuel);

    expect(stations[0].distanceKm).toBeLessThanOrEqual(NEARBY_RADIUS_KM);
    expect(stations.map((s) => s.id)).toContain(station.id);
    for (const s of stations) {
      expect(s.distanceKm).toBeLessThanOrEqual(NEARBY_RADIUS_KM);
    }
  });

  it("sorts by price", async () => {
    const { stations } = await getNearbyStations(station, fuel);
    const prices = stations.map((s) => s.price);

    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });

  it("returns nothing in the middle of the sea", async () => {
    const { total } = await getNearbyStations({ latitude: 45, longitude: -15 }, fuel);

    expect(total).toBe(0);
  });
});

describe("getLastIngest", () => {
  it("returns the last successful ingest with its counts", async () => {
    const { rows } = await pool.query<{ finished_at: Date; stations: number; changes: number }>(
      "SELECT finished_at, stations, changes FROM ingest_runs WHERE status = 'ok' ORDER BY finished_at DESC LIMIT 1",
    );
    expect(await getLastIngest()).toEqual({
      finishedAt: rows[0].finished_at,
      stations: rows[0].stations,
      changes: rows[0].changes,
    });
  });

  it("ignores failed ingests", async () => {
    const before = await getLastIngest();
    await pool.query(
      "INSERT INTO ingest_runs (started_at, finished_at, status, error) VALUES (now(), now() + interval '1 day', 'error', 'test')",
    );
    expect(await getLastIngest()).toEqual(before);
  });
});