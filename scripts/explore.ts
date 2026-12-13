const BASE_URL =
  process.env.FUEL_API_URL ??
  "https://sedeaplicaciones.minetur.gob.es/ServiciosRESTCarburantes/PreciosCarburantes";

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

console.time("download");
const today = await getJson("/EstacionesTerrestres/");
console.timeEnd("download");

const stations = today.ListaEESSPrecio;
console.log(`${today.ResultadoConsulta} | ${today.Fecha} | ${stations.length} stations`);
console.log(stations.find((station) => station.Municipio === "Vigo") ?? stations[0]);