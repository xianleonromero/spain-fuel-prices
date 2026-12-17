import { setTimeout as sleep } from "node:timers/promises";
import type { ApiStation } from "./parse.ts";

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