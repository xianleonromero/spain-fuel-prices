import type { PoolClient } from "pg";
import { pool } from "./db.ts";
import type { ApiResponse } from "./ministry.ts";
import { extractPlaces, normalizeStation, parseApiDate, type ApiStation, type Station } from "./parse.ts";

// The charts show up to 90 days; 180 leaves room and keeps the database well inside Neon's free 1 GB.
const HISTORY_DAYS = 180;

async function inTransaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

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

// The backfill reads old data, so it only adds missing stations and never overwrites current ones.
async function saveStations(client: PoolClient, stations: Station[], overwrite: boolean) {
  const onConflict = overwrite
    ? `DO UPDATE SET
         brand = EXCLUDED.brand,
         address = EXCLUDED.address,
         locality = EXCLUDED.locality,
         postal_code = EXCLUDED.postal_code,
         municipality_id = EXCLUDED.municipality_id,
         latitude = EXCLUDED.latitude,
         longitude = EXCLUDED.longitude,
         opening_hours = EXCLUDED.opening_hours,
         updated_at = EXCLUDED.updated_at`
    : "DO NOTHING";

  await client.query(
    `INSERT INTO stations (id, brand, address, locality, postal_code, municipality_id,
                           latitude, longitude, opening_hours, updated_at)
     SELECT *, now()
     FROM unnest($1::text[], $2::text[], $3::text[], $4::text[], $5::text[], $6::text[],
                 $7::float8[], $8::float8[], $9::text[])
     ON CONFLICT (id) ${onConflict}`,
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

// updated_at is the time of the Ministry's list (Fecha, in Spanish time), not the time of the download:
// if yesterday's list had to be used, the website shows yesterday's date.
async function replaceCurrentPrices(client: PoolClient, stations: Station[], listedAt: string) {
  const { stationIds, fuels, prices } = flattenPrices(stations);

  // A station that stops selling a fuel must lose that price, so we start from an empty table.
  await client.query("DELETE FROM current_prices");
  await client.query(
    `INSERT INTO current_prices (station_id, fuel, price, updated_at)
     SELECT *, to_timestamp($4, 'DD/MM/YYYY HH24:MI:SS')::timestamp AT TIME ZONE 'Europe/Madrid'
     FROM unnest($1::text[], $2::text[], $3::numeric[])`,
    [stationIds, fuels, prices, listedAt],
  );
}

// Only stores a price if it differs from the last one we have on or before that day.
async function saveHistory(client: PoolClient, stations: Station[], day: string) {
  const { stationIds, fuels, prices } = flattenPrices(stations);

  const result = await client.query(
    `INSERT INTO price_history (station_id, fuel, price, valid_from)
     SELECT n.station_id, n.fuel, n.price, $4::date
     FROM unnest($1::text[], $2::text[], $3::numeric[]) AS n (station_id, fuel, price)
     LEFT JOIN LATERAL (
       SELECT h.price
       FROM price_history h
       WHERE h.station_id = n.station_id AND h.fuel = n.fuel AND h.valid_from <= $4::date
       ORDER BY h.valid_from DESC
       LIMIT 1
     ) AS last ON true
     WHERE last.price IS DISTINCT FROM n.price
     ON CONFLICT (station_id, fuel, valid_from) DO UPDATE SET price = EXCLUDED.price`,
    [stationIds, fuels, prices, day],
  );

  return result.rowCount ?? 0;
}

async function deleteOldHistory(client: PoolClient, day: string) {
  // Keep the last price before the cutoff: the chart needs it to know the price on the first day.
  await client.query(
    `DELETE FROM price_history h
     WHERE h.valid_from < $1::date - $2::int
       AND EXISTS (
         SELECT 1 FROM price_history newer
         WHERE newer.station_id = h.station_id
           AND newer.fuel = h.fuel
           AND newer.valid_from > h.valid_from
           AND newer.valid_from <= $1::date - $2::int
       )`,
    [day, HISTORY_DAYS],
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
  const { rows } = await pool.query<{ id: number }>(
    "INSERT INTO ingest_runs (started_at, status) VALUES (now(), 'running') RETURNING id",
  );
  const runId = rows[0].id;

  try {
    const response = await download();
    const stations = prepareStations(response);
    const day = parseApiDate(response.Fecha);

    const changes = await inTransaction(async (client) => {
      // If two ingests overlap (a late scheduled run, a manual one...), the second waits for the first.
      await client.query("SELECT pg_advisory_xact_lock(1)");
      await savePlaces(client, response.ListaEESSPrecio);
      await saveStations(client, stations, true);
      await replaceCurrentPrices(client, stations, response.Fecha);
      const changes = await saveHistory(client, stations, day);
      await deleteOldHistory(client, day);
      return changes;
    });

    await pool.query(
      `UPDATE ingest_runs SET finished_at = now(), stations = $2, changes = $3, status = 'ok'
       WHERE id = $1`,
      [runId, stations.length, changes],
    );

    return { stations: stations.length, changes };
  } catch (error) {
    // Outside the transaction, so the failed run stays recorded after the rollback.
    await pool.query(
      "UPDATE ingest_runs SET finished_at = now(), status = 'error', error = $2 WHERE id = $1",
      [runId, String(error)],
    );
    throw error;
  }
}

export async function backfillDay(response: ApiResponse, day: string) {
  const stations = prepareStations(response);

  return inTransaction(async (client) => {
    await savePlaces(client, response.ListaEESSPrecio);
    await saveStations(client, stations, false);
    return saveHistory(client, stations, day);
  });
}