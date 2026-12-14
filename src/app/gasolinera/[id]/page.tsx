import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { formatDateTime, formatPrice } from "@/lib/format";
import { FUELS } from "@/lib/fuel";
import { getStation } from "@/lib/queries";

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

export default async function StationPage({ params }: PageProps<"/gasolinera/[id]">) {
  const { id } = await params;
  if (!isValidId(id)) notFound();

  const station = await loadStation(id);
  if (!station) notFound();

  const mapsUrl = `https://www.openstreetmap.org/directions?to=${station.latitude}%2C${station.longitude}`;

  return (
    <article className="space-y-8">
      <div>
        <Link href={`/?municipio=${station.municipalityId}`} className="text-sm text-muted hover:text-ink">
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
          {FUELS.map((fuel) => {
            const current = station.prices.find((p) => p.fuel === fuel.id);
            return (
              <div key={fuel.id} className="rounded-lg border border-line bg-surface p-3">
                <dt className="text-sm text-muted">{fuel.label}</dt>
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
    </article>
  );
}