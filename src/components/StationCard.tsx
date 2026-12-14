import { formatDifference, formatPrice } from "@/lib/format";
import type { StationResult } from "@/lib/queries";

type Props = {
  station: StationResult;
  position: number;
};

export function StationCard({ station, position }: Props) {
  const differenceClass = station.difference < 0 ? "text-success" : "text-muted";

  return (
    <article className="flex items-start justify-between gap-4 rounded-lg border border-line bg-surface p-4">
      <div className="min-w-0">
        <h3 className="font-semibold">
          <span className="text-muted">{position}.</span> {station.brand}
        </h3>
        <p className="text-sm text-muted">
          {station.address}
          {station.locality && `, ${station.locality}`}
        </p>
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