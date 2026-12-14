import { pool } from "./db.ts";
import { formatPlaceName } from "./format.ts";
import type { FuelId } from "./fuel.ts";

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