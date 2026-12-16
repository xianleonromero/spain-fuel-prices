import { isFuelId, type FuelId } from "./fuel.ts";

export type SearchFilters = {
  municipalityId: string;
  fuel: FuelId;
};

type RawParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

// Returns null when the URL doesn't describe a valid search.
export function parseSearchParams(params: RawParams): SearchFilters | null {
  const municipalityId = first(params.municipio)?.trim();
  const fuel = first(params.combustible)?.trim() || "gasoleo-a";

  if (!municipalityId || !/^\d{1,6}$/.test(municipalityId)) return null;
  if (!isFuelId(fuel)) return null;

  return { municipalityId, fuel };
}

export type StationFilters = {
  fuel: FuelId | null;
  days: 30 | 90;
};

// On a station page a bad value isn't an error: we fall back to the defaults.
export function parseStationParams(params: RawParams): StationFilters {
  const fuel = first(params.combustible)?.trim() ?? "";
  const days = first(params.dias)?.trim();

  return {
    fuel: isFuelId(fuel) ? fuel : null,
    days: days === "90" ? 90 : 30,
  };
}