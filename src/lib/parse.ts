import { FUELS, type FuelId } from "./fuel.ts";

// The API can drop or rename a field, so every value may be missing.
export type ApiStation = Record<string, string | undefined>;

export type Station = {
  id: string;
  brand: string;
  address: string;
  locality: string | null;
  postalCode: string | null;
  municipalityId: string;
  latitude: number;
  longitude: number;
  openingHours: string | null;
  prices: { fuel: FuelId; price: number }[];
};

export function parseDecimal(value: string | undefined): number | null {
  const text = value?.trim();
  if (!text) return null;

  const number = Number(text.replace(",", "."));
  return Number.isFinite(number) ? number : null;
}

// An empty string means the station doesn't sell that fuel.
export function parsePrice(value: string | undefined): number | null {
  const price = parseDecimal(value);
  return price !== null && price > 0 ? price : null;
}

function cleanText(value: string | undefined): string | null {
  const text = value?.trim();
  return text ? text : null;
}

// "13/12/2026 22:06:24" -> "2026-12-13"
export function parseApiDate(value: string): string {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})/.exec(value);
  if (!match) throw new Error(`Unexpected date format: ${value}`);

  const [, day, month, year] = match;
  return `${year}-${month}-${day}`;
}

// The stations already carry their province and municipality, so we don't need the Listados endpoints.
export function extractPlaces(raw: ApiStation[]) {
  const provinces = new Map<string, string>();
  const municipalities = new Map<string, { provinceId: string; name: string }>();

  for (const station of raw) {
    const provinceId = cleanText(station.IDProvincia);
    const municipalityId = cleanText(station.IDMunicipio);
    if (!provinceId || !municipalityId) continue;

    provinces.set(provinceId, cleanText(station.Provincia) ?? provinceId);
    municipalities.set(municipalityId, {
      provinceId,
      name: cleanText(station.Municipio) ?? municipalityId,
    });
  }

  return { provinces, municipalities };
}

export function normalizeStation(raw: ApiStation): Station | null {
  const id = cleanText(raw.IDEESS);
  const municipalityId = cleanText(raw.IDMunicipio);
  const latitude = parseDecimal(raw["Latitud"]);
  const longitude = parseDecimal(raw["Longitud (WGS84)"]);

  // Without these we can't store the station or place it on a map.
  if (!id || !municipalityId || latitude === null || longitude === null) return null;

  const prices: Station["prices"] = [];
  for (const fuel of FUELS) {
    const price = parsePrice(raw[fuel.apiField]);
    if (price !== null) prices.push({ fuel: fuel.id, price });
  }

  return {
    id,
    brand: cleanText(raw["Rótulo"]) ?? "Sin rótulo",
    address: cleanText(raw["Dirección"]) ?? "",
    locality: cleanText(raw["Localidad"]),
    postalCode: cleanText(raw["C.P."]),
    municipalityId,
    latitude,
    longitude,
    openingHours: cleanText(raw["Horario"]),
    prices,
  };
}