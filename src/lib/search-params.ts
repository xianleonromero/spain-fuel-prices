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