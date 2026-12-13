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