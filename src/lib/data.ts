import { cacheLife, cacheTag } from "next/cache";
import type { FuelId } from "./fuel.ts";
import type { Coordinates } from "./geo.ts";
import * as queries from "./queries.ts";

// Cached versions of the queries for pages and API routes. queries.ts stays free of Next.js,
// so the integration tests can call it directly. The ingest refreshes both tags when it ends.

export async function getProvinces() {
  "use cache";
  cacheLife("days");
  cacheTag("places");
  return queries.getProvinces();
}

export async function getMunicipalities(provinceId: string) {
  "use cache";
  cacheLife("days");
  cacheTag("places");
  return queries.getMunicipalities(provinceId);
}

export async function getMunicipality(id: string) {
  "use cache";
  cacheLife("days");
  cacheTag("places");
  return queries.getMunicipality(id);
}

export async function getCheapestStations(municipalityId: string, fuel: FuelId) {
  "use cache";
  cacheLife("hours");
  cacheTag("prices");
  return queries.getCheapestStations(municipalityId, fuel);
}

export async function getStation(id: string) {
  "use cache";
  cacheLife("hours");
  cacheTag("prices");
  return queries.getStation(id);
}

export async function getPriceHistory(stationId: string, fuel: FuelId, fromDate: string) {
  "use cache";
  cacheLife("hours");
  cacheTag("prices");
  return queries.getPriceHistory(stationId, fuel, fromDate);
}

export async function getNearbyStations(center: Coordinates, fuel: FuelId) {
  "use cache";
  cacheLife("hours");
  cacheTag("prices");
  return queries.getNearbyStations(center, fuel);
}

export async function getLastUpdate() {
  "use cache";
  cacheLife("hours");
  cacheTag("prices");
  return queries.getLastUpdate();
}