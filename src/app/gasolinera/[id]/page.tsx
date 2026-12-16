import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache, Suspense } from "react";
import { PriceHistory } from "@/components/PriceHistory";
import { formatDateTime, formatPrice } from "@/lib/format";
import { FUELS } from "@/lib/fuel";
import { getStation } from "@/lib/queries";
import { parseStationParams } from "@/lib/search-params";

// generateMetadata and the page both need the station; cache() makes it a single query per request.
const loadStation = cache(getStation);

function isValidId(id: string) {
  return /^\d{1,7}$/.test(id);
}

export async function generateMetadata({ params }: PageProps<"/gasolinera/[id]">): Promise<Metadata> {
  const { id } = await params;
  const station = isValidId(id) ? await loadStation(id) : null;

  if (!station) return { title: "Gasolinera no encontrada" };
  return {
    title: `${station.brand} en ${station.municipality}`,
    description: `Precios de hoy e histórico de ${station.brand}, ${station.address} (${station.municipality}).`,
  };
}

const linkClass = "rounded-lg px-3 py-1 text-sm";
const activeClass = "bg-accent text-page";
const inactiveClass = "border border-line hover:border-accent";

export default async function StationPage({ params, searchParams }: PageProps<"/gasolinera/[id]">) {
  const { id } = await params;
  if (!isValidId(id)) notFound();

  const station = await loadStation(id);
  if (!station) notFound();

  const filters = parseStationParams(await searchParams);
  const soldFuels = FUELS.filter((fuel) => station.prices.some((p) => p.fuel === fuel.id));
  const fuel = soldFuels.find((f) => f.id === filters.fuel) ?? soldFuels[0];

  const mapsUrl = `https://www.openstreetmap.org/directions?to=${station.latitude}%2C${station.longitude}`;

  return (
    <article className="space-y-8">
      <div>
        <Link
          href={`/?municipio=${station.municipalityId}&combustible=${fuel?.id ?? "gasoleo-a"}`}
          className="text-sm text-muted hover:text-ink"
        >
          ← Gasolineras de {station.municipality}
        </Link>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">{station.brand}</h1>
        <p className="mt-1 text-muted">
          {station.address}
          {station.postalCode && `, ${station.postalCode}`} {station.municipality} ({station.province})
        </p>
        {station.openingHours && <p className="mt-1 text-sm">Horario: {station.openingHours}</p>}
        <a
          href={mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-block text-accent underline underline-offset-2 hover:text-accent-hover"
        >
          Cómo llegar (OpenStreetMap)
        </a>
      </div>

      <section aria-labelledby="prices-title">
        <h2 id="prices-title" className="text-xl font-semibold">
          Precios de hoy
        </h2>
        {station.updatedAt && (
          <p className="text-sm text-muted">Actualizados el {formatDateTime(station.updatedAt)}</p>
        )}
        <dl className="mt-3 grid gap-3 sm:grid-cols-4">
          {FUELS.map((f) => {
            const current = station.prices.find((p) => p.fuel === f.id);
            return (
              <div key={f.id} className="rounded-lg border border-line bg-surface p-3">
                <dt className="text-sm text-muted">{f.label}</dt>
                <dd className="text-lg font-bold tabular-nums">
                  {current ? (
                    formatPrice(current.price)
                  ) : (
                    <span className="text-base font-normal text-muted">No disponible</span>
                  )}
                </dd>
              </div>
            );
          })}
        </dl>
      </section>

      {fuel && (
        <section aria-labelledby="history-title" className="space-y-4">
          <h2 id="history-title" className="text-xl font-semibold">
            Evolución del precio
          </h2>

          <div className="flex flex-wrap gap-4">
            <nav aria-label="Combustible" className="flex flex-wrap gap-2">
              {soldFuels.map((f) => (
                <Link
                  key={f.id}
                  href={`/gasolinera/${station.id}?combustible=${f.id}&dias=${filters.days}`}
                  scroll={false}
                  aria-current={f.id === fuel.id ? "page" : undefined}
                  className={`${linkClass} ${f.id === fuel.id ? activeClass : inactiveClass}`}
                >
                  {f.label}
                </Link>
              ))}
            </nav>
            <nav aria-label="Periodo" className="flex gap-2">
              {([30, 90] as const).map((days) => (
                <Link
                  key={days}
                  href={`/gasolinera/${station.id}?combustible=${fuel.id}&dias=${days}`}
                  scroll={false}
                  aria-current={days === filters.days ? "page" : undefined}
                  className={`${linkClass} ${days === filters.days ? activeClass : inactiveClass}`}
                >
                  {days} días
                </Link>
              ))}
            </nav>
          </div>

          {/* The key makes the fallback show again every time the fuel or the period changes. */}
          <Suspense
            key={`${fuel.id}-${filters.days}`}
            fallback={
              <div className="h-56 max-w-xl animate-pulse rounded-lg bg-line">
                <span className="sr-only">Cargando la gráfica…</span>
              </div>
            }
          >
            <PriceHistory stationId={station.id} fuel={fuel.id} fuelLabel={fuel.label} days={filters.days} />
          </Suspense>
        </section>
      )}
    </article>
  );
}