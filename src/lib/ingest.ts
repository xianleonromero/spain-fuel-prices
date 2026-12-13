import type { PoolClient } from "pg";
import { pool } from "./db.ts";
import type { ApiResponse } from "./ministry.ts";
import { extractPlaces, normalizeStation, type ApiStation, type Station } from "./parse.ts";

async function savePlaces(client: PoolClient, raw: ApiStation[]) {
  const { provinces, municipalities } = extractPlaces(raw);

  await client.query(
    `INSERT INTO provinces (id, name)
     SELECT * FROM unnest($1::text[], $2::text[])
     ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name`,
    [[...provinces.keys()], [...provinces.values()]],
  );

  const rows = [...municipalities];
  await client.query(
    `INSERT INTO municipalities (id, province_id, name)
     SELECT * FROM unnest($1::text[], $2::text[], $3::text[])
     ON CONFLICT (id) DO UPDATE SET province_id = EXCLUDED.province_id, name = EXCLUDED.name`,
    [rows.map(([id]) => id), rows.map(([, m]) => m.provinceId), rows.map(([, m]) => m.name)],
  );
}

async function saveStations(client: PoolClient, stations: Station[]) {
  await client.query(
    `INSERT INTO stations (id, brand, address, locality, postal_code, municipality_id,
                           latitude, longitude, opening_hours, updated_at)
     SELECT *, now()
     FROM unnest($1::text[], $2::text[], $3::text[], $4::text[], $5::text[], $6::text[],
                 $7::float8[], $8::float8[], $9::text[])
     ON CONFLICT (id) DO UPDATE SET
       brand = EXCLUDED.brand,
       address = EXCLUDED.address,
       locality = EXCLUDED.locality,
       postal_code = EXCLUDED.postal_code,
       municipality_id = EXCLUDED.municipality_id,
       latitude = EXCLUDED.latitude,
       longitude = EXCLUDED.longitude,
       opening_hours = EXCLUDED.opening_hours,
       updated_at = EXCLUDED.updated_at`,
    [
      stations.map((s) => s.id),
      stations.map((s) => s.brand),
      stations.map((s) => s.address),
      stations.map((s) => s.locality),
      stations.map((s) => s.postalCode),
      stations.map((s) => s.municipalityId),
      stations.map((s) => s.latitude),
      stations.map((s) => s.longitude),
      stations.map((s) => s.openingHours),
    ],
  );
}

function flattenPrices(stations: Station[]) {
  const stationIds: string[] = [];
  const fuels: string[] = [];
  const prices: number[] = [];

  for (const station of stations) {
    for (const { fuel, price } of station.prices) {
      stationIds.push(station.id);
      fuels.push(fuel);
      prices.push(price);
    }
  }

  return { stationIds, fuels, prices };
}

async function replaceCurrentPrices(client: PoolClient, stations: Station[]) {
  const { stationIds, fuels, prices } = flattenPrices(stations);

  // A station that stops selling a fuel must lose that price, so we start from an empty table.
  await client.query("DELETE FROM current_prices");
  await client.query(
    `INSERT INTO current_prices (station_id, fuel, price, updated_at)
     SELECT *, now() FROM unnest($1::text[], $2::text[], $3::numeric[])`,
    [stationIds, fuels, prices],
  );
}

export function prepareStations(response: ApiResponse) {
  const stations = response.ListaEESSPrecio.map(normalizeStation).filter(
    (station) => station !== null,
  );

  // ON CONFLICT fails if the same id appears twice in one insert, so keep one per id.
  return [...new Map(stations.map((station) => [station.id, station])).values()];
}

export async function ingest(download: () => Promise<ApiResponse>) {
  const response = await download();
  const stations = prepareStations(response);

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await savePlaces(client, response.ListaEESSPrecio);
    await saveStations(client, stations);
    await replaceCurrentPrices(client, stations);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }

  return { stations: stations.length };
}