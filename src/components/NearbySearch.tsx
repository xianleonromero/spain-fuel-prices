"use client";

import { useState } from "react";
import { StationCard } from "@/components/StationCard";
import { formatPrice } from "@/lib/format";
import { FUELS, type FuelId } from "@/lib/fuel";
import type { NearbyStation } from "@/lib/queries";

type NearbyResult = {
  stations: NearbyStation[];
  average: number | null;
  total: number;
};

// One state at a time: it can't be "loading" and "error" at once.
type Status =
  | { kind: "idle" }
  | { kind: "locating" }
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "done"; fuel: FuelId; result: NearbyResult };

export function NearbySearch({ fuel }: { fuel: FuelId }) {
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const busy = status.kind === "locating" || status.kind === "loading";

  async function loadStations(position: GeolocationPosition, requestedFuel: FuelId) {
    setStatus({ kind: "loading" });

    // Three decimals is about 100 m: enough to find stations, without sending your exact position.
    const lat = position.coords.latitude.toFixed(3);
    const lng = position.coords.longitude.toFixed(3);

    try {
      const response = await fetch(
        `/api/stations/nearby?lat=${lat}&lng=${lng}&combustible=${requestedFuel}`,
      );
      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      setStatus({ kind: "done", fuel: requestedFuel, result: await response.json() });
    } catch {
      setStatus({
        kind: "error",
        message: "No se pudieron cargar las gasolineras cercanas. Inténtalo otra vez.",
      });
    }
  }

  function handleClick() {
    if (!("geolocation" in navigator)) {
      setStatus({ kind: "error", message: "Tu navegador no puede compartir tu ubicación." });
      return;
    }

    setStatus({ kind: "locating" });
    navigator.geolocation.getCurrentPosition(
      (position) => loadStations(position, fuel),
      (error) =>
        setStatus({
          kind: "error",
          message:
            error.code === error.PERMISSION_DENIED
              ? "No has dado permiso para usar tu ubicación. Puedes buscar por municipio."
              : "No hemos podido saber dónde estás. Inténtalo otra vez.",
        }),
      { timeout: 10_000, maximumAge: 60_000 },
    );
  }

  const fuelLabel =
    status.kind === "done" ? FUELS.find((f) => f.id === status.fuel)?.label : undefined;

  return (
    <div className="mt-4">
      <button
        type="button"
        onClick={handleClick}
        disabled={busy}
        className="rounded-lg border border-line bg-surface px-4 py-2 hover:border-accent disabled:opacity-60"
      >
        {status.kind === "locating"
          ? "Buscando tu ubicación…"
          : status.kind === "loading"
            ? "Cargando gasolineras…"
            : "Buscar cerca de mí"}
      </button>

      {/* aria-live reads the new message aloud when it appears. */}
      <div aria-live="polite">
        {status.kind === "error" && <p className="mt-2 text-sm text-danger">{status.message}</p>}

        {status.kind === "done" && status.result.total === 0 && (
          <p className="mt-4 text-muted">No hay gasolineras con {fuelLabel} a menos de 10 km.</p>
        )}

        {status.kind === "done" && status.result.total > 0 && status.result.average !== null && (
          <section aria-labelledby="nearby-title" className="mt-6">
            <h2 id="nearby-title" className="text-xl font-semibold">
              {fuelLabel} a menos de 10 km
            </h2>
            <p className="mt-1 mb-4 text-sm text-muted">
              {status.result.total} {status.result.total === 1 ? "gasolinera" : "gasolineras"} ·
              media de la zona {formatPrice(status.result.average)}
              {status.result.total > status.result.stations.length &&
                ` · se muestran las ${status.result.stations.length} más baratas`}
            </p>
            <ol className="space-y-3">
              {status.result.stations.map((station, index) => (
                <li key={station.id}>
                  <StationCard
                    station={station}
                    position={index + 1}
                    fuel={status.fuel}
                    distanceKm={station.distanceKm}
                  />
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>
    </div>
  );
}