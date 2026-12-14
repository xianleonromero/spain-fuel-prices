import { SearchForm } from "@/components/SearchForm";
import { StationCard } from "@/components/StationCard";
import { formatPrice } from "@/lib/format";
import { FUELS } from "@/lib/fuel";
import { getCheapestStations, getMunicipalities, getMunicipality, getProvinces } from "@/lib/queries";
import { parseSearchParams } from "@/lib/search-params";

export default async function Home({ searchParams }: PageProps<"/">) {
  const filters = parseSearchParams(await searchParams);
  const provinces = await getProvinces();
  const municipality = filters ? await getMunicipality(filters.municipalityId) : null;
  const municipalities = municipality ? await getMunicipalities(municipality.provinceId) : [];
  const results =
    filters && municipality ? await getCheapestStations(municipality.id, filters.fuel) : null;
  const fuelLabel = FUELS.find((fuel) => fuel.id === filters?.fuel)?.label;

  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight">Encuentra la gasolinera más barata</h1>
      <p className="mt-2 mb-6 text-muted">
        Elige provincia, municipio y combustible para ver los precios de hoy.
      </p>

      {/* The key remounts the form when the URL changes, so the Back button also updates the selects. */}
      <SearchForm
        key={`${municipality?.id}-${filters?.fuel}`}
        provinces={provinces}
        initialProvinceId={municipality?.provinceId}
        initialMunicipalities={municipalities}
        initialMunicipalityId={municipality?.id}
        initialFuel={filters?.fuel}
      />

      <section aria-labelledby="results-title" className="mt-8">
        {filters && !municipality && (
          <p id="results-title" className="text-muted">
            No encontramos ese municipio. Elige otro en el formulario.
          </p>
        )}

        {municipality && results && results.total === 0 && (
          <p id="results-title" className="text-muted">
            Ninguna gasolinera de {municipality.name} vende {fuelLabel} ahora mismo.
          </p>
        )}

        {filters && municipality && results && results.total > 0 && results.average !== null && (
          <>
            <h2 id="results-title" className="text-xl font-semibold">
              {fuelLabel} en {municipality.name}
            </h2>
            <p className="mt-1 mb-4 text-sm text-muted">
              {results.total} {results.total === 1 ? "gasolinera" : "gasolineras"} · media del
              municipio {formatPrice(results.average)}
              {results.total > results.stations.length && ` · se muestran las ${results.stations.length} más baratas`}
            </p>
            <ol className="space-y-3">
              {results.stations.map((station, index) => (
                <li key={station.id}>
                  <StationCard station={station} position={index + 1} fuel={filters.fuel} />
                </li>
              ))}
            </ol>
          </>
        )}
      </section>
    </>
  );
}