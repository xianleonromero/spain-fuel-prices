import { mkdir, writeFile } from "node:fs/promises";

const BASE_URL =
  process.env.FUEL_API_URL ??
  "https://sedeaplicaciones.minetur.gob.es/ServiciosRESTCarburantes/PreciosCarburantes";

// A Coruña, Madrid and Pontevedra: big cities and small towns in the same sample.
const FIXTURE_PROVINCES = ["15", "28", "36"];
const STATIONS_PER_PROVINCE = 7;

type ApiStation = Record<string, string>;

type ApiResponse = {
  Fecha: string;
  ListaEESSPrecio: ApiStation[];
  Nota: string;
  ResultadoConsulta: string;
};

async function getJson(path: string): Promise<ApiResponse> {
  const response = await fetch(`${BASE_URL}${path}`, {
    // Without this header the API answers in XML.
    headers: {
      Accept: "application/json",
      "User-Agent": "spain-fuel-prices (github.com/xianleonromero/spain-fuel-prices)",
    },
    signal: AbortSignal.timeout(60_000),
  });

  if (!response.ok) {
    throw new Error(`GET ${path} failed: ${response.status} ${response.statusText}`);
  }

  return (await response.json()) as ApiResponse;
}

function formatDate(date: Date) {
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${day}-${month}-${date.getFullYear()}`;
}

async function writeJson(path: string, data: unknown) {
  await writeFile(path, JSON.stringify(data, null, 2) + "\n");
}

console.time("download");
const today = await getJson("/EstacionesTerrestres/");
console.timeEnd("download");

const stations = today.ListaEESSPrecio;
console.log(`${today.ResultadoConsulta} | ${today.Fecha} | ${stations.length} stations`);
console.log(stations.find((station) => station.Municipio === "Vigo") ?? stations[0]);

if (process.argv.includes("--save")) {
  const sample = FIXTURE_PROVINCES.flatMap((provinceId) =>
    stations
      .filter((station) => station.IDProvincia === provinceId)
      .slice(0, STATIONS_PER_PROVINCE),
  );
  const sampleIds = new Set(sample.map((station) => station.IDEESS));

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const history = await getJson(`/EstacionesTerrestresHist/${formatDate(yesterday)}`);
  const historySample = history.ListaEESSPrecio.filter((station) =>
    sampleIds.has(station.IDEESS),
  );

  await mkdir("tests/fixtures", { recursive: true });
  await writeJson("tests/fixtures/stations.json", { ...today, ListaEESSPrecio: sample });
  await writeJson("tests/fixtures/history.json", { ...history, ListaEESSPrecio: historySample });
  console.log(`Saved ${sample.length} stations and ${historySample.length} history records`);
}