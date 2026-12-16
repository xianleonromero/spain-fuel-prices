import Link from "next/link";
import { formatDifference, formatDistance, formatPrice } from "@/lib/format";
import type { FuelId } from "@/lib/fuel";
import type { StationResult } from "@/lib/queries";

type Props = {
  station: StationResult;
  position: number;
  fuel: FuelId;
  distanceKm?: number;
};

export function StationCard({ station, position, fuel, distanceKm }: Props) {
  const differenceClass = station.difference < 0 ? "text-success" : "text-muted";

  return (
    <article className="relative flex items-start justify-between gap-4 rounded-lg border border-line bg-surface p-4 hover:border-accent">
      <div className="min-w-0">
        <h3 className="font-semibold">
          <span className="text-muted">{position}.</span>{" "}
          {/* The ::after covers the whole card, so the card is clickable but there's only one link. */}
          <Link href={`/gasolinera/${station.id}?combustible=${fuel}`} className="after:absolute after:inset-0">
            {station.brand}
          </Link>
        </h3>
        <p className="text-sm text-muted">
          {station.address}
          {station.locality && `, ${station.locality}`}
        </p>
        {distanceKm !== undefined && (
          <p className="text-sm text-muted">A {formatDistance(distanceKm)}</p>
        )}
      </div>
      <div className="shrink-0 text-right">
        <p className="text-xl font-bold tabular-nums">{formatPrice(station.price)}</p>
        <p className={`text-sm tabular-nums ${differenceClass}`}>
          {formatDifference(station.difference)}
        </p>
      </div>
    </article>
  );
}