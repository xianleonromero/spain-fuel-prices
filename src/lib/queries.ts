import { pool } from "./db.ts";
import { formatPlaceName } from "./format.ts";
import type { FuelId } from "./fuel.ts";
import type { PricePoint } from "./series.ts";
import { boundingBox, distanceKm, type Coordinates } from "./geo.ts";

export type Place = {
  id: string;
  name: string;
};

export type Municipality = Place & {
  provinceId: string;
  province: string;
};

export type StationResult = {
  id: string;
  brand: string;
  address: string;
  locality: string | null;
  price: number;
  difference: number;
};

// Sorted here and not in SQL: the database collation may put "Ávila" after "Zaragoza".
const collator = new Intl.Collator("es");

function byName(a: Place, b: Place) {
  return collator.compare(a.name, b.name);
}

export async function getProvinces(): Promise<Place[]> {
  const { rows } = await pool.query<Place>("SELECT id, name FROM provinces");
  return rows.map((row) => ({ id: row.id, name: formatPlaceName(row.name) })).sort(byName);
}

export async function getMunicipalities(provinceId: string): Promise<Place[]> {
  const { rows } = await pool.query<Place>(
    "SELECT id, name FROM municipalities WHERE province_id = $1",
    [provinceId],
  );
  return rows.sort(byName);
}

export async function getMunicipality(id: string): Promise<Municipality | null> {
  const { rows } = await pool.query<Municipality>(
    `SELECT m.id, m.name, m.province_id AS "provinceId", p.name AS province
     FROM municipalities m
     JOIN provinces p ON p.id = m.province_id
     WHERE m.id = $1`,
    [id],
  );
  const row = rows[0];
  return row ? { ...row, province: formatPlaceName(row.province) } : null;
}

export async function getCheapestStations(municipalityId: string, fuel: FuelId) {
  // The window function computes the average over every station, before LIMIT cuts the list.
  const { rows } = await pool.query<{
    id: string;
    brand: string;
    address: string;
    locality: string | null;
    price: string;
    difference: string;
    average: string;
    total: string;
  }>(
    `SELECT s.id, s.brand, s.address, s.locality, cp.price,
            round(cp.price - avg(cp.price) OVER (), 3) AS difference,
            round(avg(cp.price) OVER (), 3) AS average,
            count(*) OVER () AS total
     FROM current_prices cp
     JOIN stations s ON s.id = cp.station_id
     WHERE s.municipality_id = $1 AND cp.fuel = $2
     ORDER BY cp.price, s.brand
     LIMIT 50`,
    [municipalityId, fuel],
  );

  // pg returns numeric and count as strings so they don't lose precision.
  const stations: StationResult[] = rows.map((row) => ({
    id: row.id,
    brand: row.brand,
    address: row.address,
    locality: row.locality,
    price: Number(row.price),
    difference: Number(row.difference),
  }));

  return {
    stations,
    average: rows.length > 0 ? Number(rows[0].average) : null,
    total: rows.length > 0 ? Number(rows[0].total) : 0,
  };
}

export type StationDetails = {
  id: string;
  brand: string;
  address: string;
  locality: string | null;
  postalCode: string | null;
  openingHours: string | null;
  latitude: number;
  longitude: number;
  municipalityId: string;
  municipality: string;
  province: string;
  prices: { fuel: FuelId; price: number }[];
  updatedAt: Date | null;
};

export async function getStation(id: string): Promise<StationDetails | null> {
  const { rows } = await pool.query<Omit<StationDetails, "prices" | "updatedAt">>(
    `SELECT s.id, s.brand, s.address, s.locality, s.postal_code AS "postalCode",
            s.opening_hours AS "openingHours", s.latitude, s.longitude,
            s.municipality_id AS "municipalityId", m.name AS municipality, p.name AS province
     FROM stations s
     JOIN municipalities m ON m.id = s.municipality_id
     JOIN provinces p ON p.id = m.province_id
     WHERE s.id = $1`,
    [id],
  );
  const station = rows[0];
  if (!station) return null;

  const prices = await pool.query<{ fuel: FuelId; price: string; updated_at: Date }>(
    "SELECT fuel, price, updated_at FROM current_prices WHERE station_id = $1",
    [id],
  );

  return {
    ...station,
    province: formatPlaceName(station.province),
    prices: prices.rows.map((row) => ({ fuel: row.fuel, price: Number(row.price) })),
    updatedAt: prices.rows[0]?.updated_at ?? null,
  };
}

// Also returns the last change before fromDate, so the chart knows the price on its first day.
export async function getPriceHistory(
  stationId: string,
  fuel: FuelId,
  fromDate: string,
): Promise<PricePoint[]> {
  const { rows } = await pool.query<{ date: string; price: string }>(
    `SELECT valid_from::text AS date, price
     FROM price_history
     WHERE station_id = $1 AND fuel = $2
       AND valid_from >= coalesce(
         (SELECT max(valid_from) FROM price_history
          WHERE station_id = $1 AND fuel = $2 AND valid_from <= $3::date),
         $3::date
       )
     ORDER BY valid_from`,
    [stationId, fuel, fromDate],
  );

  return rows.map((row) => ({ date: row.date, price: Number(row.price) }));
}

export const NEARBY_RADIUS_KM = 10;
const NEARBY_LIMIT = 20;

export type NearbyStation = StationResult & {
  distanceKm: number;
};

export async function getNearbyStations(center: Coordinates, fuel: FuelId) {
  const box = boundingBox(center, NEARBY_RADIUS_KM);

  // The rectangle is a quick first filter in SQL; the exact distance is worked out below.
  const { rows } = await pool.query<{
    id: string;
    brand: string;
    address: string;
    locality: string | null;
    latitude: number;
    longitude: number;
    price: string;
  }>(
    `SELECT s.id, s.brand, s.address, s.locality, s.latitude, s.longitude, cp.price
     FROM current_prices cp
     JOIN stations s ON s.id = cp.station_id
     WHERE cp.fuel = $1
       AND s.latitude BETWEEN $2 AND $3
       AND s.longitude BETWEEN $4 AND $5`,
    [fuel, box.minLat, box.maxLat, box.minLng, box.maxLng],
  );

  // The corners of the rectangle are further than 10 km, so we drop them here.
  const inside = rows
    .map((row) => ({ ...row, price: Number(row.price), distanceKm: distanceKm(center, row) }))
    .filter((row) => row.distanceKm <= NEARBY_RADIUS_KM)
    .sort((a, b) => a.price - b.price || a.distanceKm - b.distanceKm);

  if (inside.length === 0) return { stations: [], average: null, total: 0 };

  const average = inside.reduce((sum, row) => sum + row.price, 0) / inside.length;

  const stations: NearbyStation[] = inside.slice(0, NEARBY_LIMIT).map((row) => ({
    id: row.id,
    brand: row.brand,
    address: row.address,
    locality: row.locality,
    price: row.price,
    // Rounded like in SQL, so a tiny difference doesn't show as "+0,000 €".
    difference: Math.round((row.price - average) * 1000) / 1000,
    distanceKm: row.distanceKm,
  }));

  return { stations, average: Math.round(average * 1000) / 1000, total: inside.length };
}

export type IngestRun = {
  finishedAt: Date;
  stations: number;
  changes: number;
};


export async function getLastIngest(): Promise<IngestRun | null> {
  const { rows } = await pool.query<IngestRun>(
    `SELECT finished_at AS "finishedAt", stations, changes
     FROM ingest_runs
     WHERE status = 'ok'
     ORDER BY finished_at DESC
     LIMIT 1`,
  );
  return rows[0] ?? null;
}