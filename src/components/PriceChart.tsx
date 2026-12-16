import { scaleLinear, stepPath } from "@/lib/chart";
import { formatPrice, formatShortDate } from "@/lib/format";
import type { DailyPoint } from "@/lib/series";

type Props = {
  series: DailyPoint[];
  fuelLabel: string;
};

const WIDTH = 420;
const HEIGHT = 210;
const MARGIN = { top: 12, right: 12, bottom: 26, left: 56 };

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
  const x = scaleLinear([0, series.length - 1], [MARGIN.left, WIDTH - MARGIN.right]);
  const y = scaleLinear([min - padding, max + padding], [HEIGHT - MARGIN.bottom, MARGIN.top]);

  const yTicks = min === max ? [min] : [min, (min + max) / 2, max];
  const xTicks = [0, Math.floor((series.length - 1) / 2), series.length - 1];
  const path = stepPath(known.map((point) => ({ x: x(point.index), y: y(point.price) })));

  const summary =
    `${fuelLabel} en los últimos ${series.length} días: de ${formatPrice(first.price)} ` +
    `a ${formatPrice(last.price)}. Mínimo ${formatPrice(min)}, máximo ${formatPrice(max)}.`;

  return (
    <figure className="max-w-xl">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-labelledby="chart-title chart-summary"
        className="h-auto w-full"
      >
        <title id="chart-title">{`Evolución del precio de ${fuelLabel}`}</title>

        {yTicks.map((tick) => (
          <g key={tick}>
            <line
              x1={MARGIN.left}
              x2={WIDTH - MARGIN.right}
              y1={y(tick)}
              y2={y(tick)}
              className="stroke-line"
            />
            <text
              x={MARGIN.left - 6}
              y={y(tick)}
              dy="0.32em"
              textAnchor="end"
              fontSize={12}
              className="fill-muted"
            >
              {formatPrice(tick)}
            </text>
          </g>
        ))}

        {xTicks.map((tick, i) => (
          <text
            key={tick}
            x={x(tick)}
            y={HEIGHT - 6}
            textAnchor={i === 0 ? "start" : i === xTicks.length - 1 ? "end" : "middle"}
            fontSize={12}
            className="fill-muted"
          >
            {formatShortDate(series[tick].date)}
          </text>
        ))}

        <path d={path} fill="none" strokeWidth={2} className="stroke-accent" />
        <circle cx={x(last.index)} cy={y(last.price)} r={3.5} className="fill-accent" />
      </svg>

      <figcaption id="chart-summary" className="mt-2 text-sm text-muted">
        {summary}
      </figcaption>
    </figure>
  );
}