import { scaleLinear, stepPath } from "@/lib/chart";
import { formatPrice, formatShortDate } from "@/lib/format";
import type { DailyPoint } from "@/lib/series";

type Props = {
  series: DailyPoint[];
  fuelLabel: string;
};

// The SVG stretches to fill the width, so its coordinates are percentages (0 to 100) of the plot.
// The labels are HTML on top of it: that way the text keeps the same size on a phone and on a big screen.
export function PriceChart({ series, fuelLabel }: Props) {
  // Keep the position of each day, so a station without early data starts further right.
  const known = series.flatMap((point, index) =>
    point.price === null ? [] : [{ index, date: point.date, price: point.price }],
  );

  if (known.length === 0) {
    return <p className="text-muted">Todavía no hay histórico de {fuelLabel} para este periodo.</p>;
  }

  const prices = known.map((point) => point.price);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const first = known[0];
  const last = known[known.length - 1];

  // A bit of space above and below, so the line never touches the edges.
  const padding = Math.max((max - min) * 0.15, 0.005);
  const x = scaleLinear([0, series.length - 1], [0, 100]);
  const y = scaleLinear([min - padding, max + padding], [100, 0]);

  const yTicks = min === max ? [min] : [min, (min + max) / 2, max];
  const xTicks = [0, Math.floor((series.length - 1) / 2), series.length - 1];
  const path = stepPath(known.map((point) => ({ x: x(point.index), y: y(point.price) })));

  const summary =
    `${fuelLabel} en los últimos ${series.length} días: de ${formatPrice(first.price)} ` +
    `a ${formatPrice(last.price)}. Mínimo ${formatPrice(min)}, máximo ${formatPrice(max)}.`;

  return (
    <figure className="max-w-xl">
      {/* The left padding leaves room for the prices, which hang off the left side of the plot. */}
      <div className="pr-1 pl-16">
        <div className="relative h-44 sm:h-52">
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            role="img"
            aria-labelledby="chart-title chart-summary"
            className="absolute inset-0 h-full w-full overflow-visible"
          >
            <title id="chart-title">{`Evolución del precio de ${fuelLabel}`}</title>
            {yTicks.map((tick) => (
              <line
                key={tick}
                x1={0}
                x2={100}
                y1={y(tick)}
                y2={y(tick)}
                vectorEffect="non-scaling-stroke"
                className="stroke-line"
              />
            ))}
            {/* non-scaling-stroke keeps the line 2px thick even though the SVG is stretched. */}
            <path d={path} fill="none" strokeWidth={2} vectorEffect="non-scaling-stroke" className="stroke-accent" />
          </svg>

          {/* The summary below already says all this to screen readers, so the labels are hidden from them. */}
          {yTicks.map((tick) => (
            <span
              key={tick}
              aria-hidden="true"
              style={{ top: `${y(tick)}%` }}
              className="absolute right-full mr-2 -translate-y-1/2 text-xs whitespace-nowrap text-muted tabular-nums"
            >
              {formatPrice(tick)}
            </span>
          ))}
          <span
            aria-hidden="true"
            style={{ left: `${x(last.index)}%`, top: `${y(last.price)}%` }}
            className="absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent"
          />
        </div>

        <div aria-hidden="true" className="relative mt-1 h-5 text-xs text-muted">
          {xTicks.map((tick, i) => (
            <span
              key={tick}
              style={{ left: `${x(tick)}%` }}
              className={`absolute whitespace-nowrap ${
                i === 0 ? "" : i === xTicks.length - 1 ? "-translate-x-full" : "-translate-x-1/2"
              }`}
            >
              {formatShortDate(series[tick].date)}
            </span>
          ))}
        </div>
      </div>

      <figcaption id="chart-summary" className="mt-2 text-sm text-muted">
        {summary}
      </figcaption>
    </figure>
  );
}