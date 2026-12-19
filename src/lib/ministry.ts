import { setTimeout as sleep } from "node:timers/promises";
import type { ApiStation } from "./parse.ts";
import { addDays, todayInSpain } from "./series.ts";

export type ApiResponse = {
  Fecha: string;
  ListaEESSPrecio: ApiStation[];
  ResultadoConsulta: string;
};

// energia works from Spain but times out from GitHub; sedeaplicaciones is reachable from GitHub but often returns 503.
const DEFAULT_BASE_URLS = [
  "https://energia.serviciosmin.gob.es/ServiciosRestCarburantes/PreciosCarburantes",
  "https://sedeaplicaciones.minetur.gob.es/ServiciosRESTCarburantes/PreciosCarburantes",
];

const ATTEMPTS = 3;

function getBaseUrls() {
  return process.env.FUEL_API_URL ? [process.env.FUEL_API_URL] : DEFAULT_BASE_URLS;
}

export function describeError(error: unknown) {
  if (!(error instanceof Error)) return String(error);
  // fetch only says "fetch failed"; the useful part (timeout, DNS...) is in the cause.
  return error.cause instanceof Error ? `${error.message}: ${error.cause.message}` : error.message;
}

async function getJson(url: string): Promise<ApiResponse> {
  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
      "User-Agent": "spain-fuel-prices (github.com/xianleonromero/spain-fuel-prices)",
    },
    signal: AbortSignal.timeout(60_000),
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status} ${response.statusText}`.trim());
  }

  const data = (await response.json()) as ApiResponse;
  if (data.ResultadoConsulta !== "OK") {
    throw new Error(`The API answered ResultadoConsulta=${data.ResultadoConsulta}`);
  }

  return data;
}

export async function fetchFromMinistry(path: string): Promise<ApiResponse> {
  let lastError: unknown;

  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    for (const baseUrl of getBaseUrls()) {
      try {
        return await getJson(`${baseUrl}${path}`);
      } catch (error) {
        lastError = error;
        console.warn(`Attempt ${attempt} failed for ${new URL(baseUrl).host}: ${describeError(error)}`);
      }
    }

    if (attempt < ATTEMPTS) await sleep(attempt * 5_000);
  }

  throw lastError;
}

// Spain has about 11,500 stations. A list with far fewer is a fault on the Ministry's side: on 19/12/2026
// it answered "OK" with an empty list for hours. Saving it would leave the website without prices.
const MIN_STATIONS = 10_000;

export function historyPath(day: string) {
  const [year, month, dayOfMonth] = day.split("-");
  return `/EstacionesTerrestresHist/${dayOfMonth}-${month}-${year}`;
}

// Today's prices. If today's list comes incomplete, it uses yesterday's, so the website shows
// yesterday's prices (with their date) until the Ministry fixes it, instead of showing nothing.
export async function fetchCurrentPrices(): Promise<ApiResponse> {
  const today = await fetchFromMinistry("/EstacionesTerrestres/");
  if (today.ListaEESSPrecio.length >= MIN_STATIONS) return today;

  console.warn(`Today's list has only ${today.ListaEESSPrecio.length} stations; using yesterday's`);
  const yesterday = await fetchFromMinistry(historyPath(addDays(todayInSpain(), -1)));
  if (yesterday.ListaEESSPrecio.length >= MIN_STATIONS) return yesterday;

  throw new Error(
    `The API answered with ${today.ListaEESSPrecio.length} stations today and ${yesterday.ListaEESSPrecio.length} yesterday`,
  );
}