import { io } from "next/cache";
import { PriceChart } from "@/components/PriceChart";
import { formatPrice } from "@/lib/format";
import type { FuelId } from "@/lib/fuel";
import { getPriceHistory } from "@/lib/data";
import { addDays, buildDailySeries, todayInSpain } from "@/lib/series";

type Props = {
  stationId: string;
  fuel: FuelId;
  fuelLabel: string;
  days: number;
};

export async function PriceHistory({ stationId, fuel, fuelLabel, days }: Props) {
  // "Today" changes at midnight, so it's read on every visit instead of being saved with the page.
  await io();
  const today = todayInSpain();
  const history = await getPriceHistory(stationId, fuel, addDays(today, -(days - 1)));
  const series = buildDailySeries(history, today, days);

  return (
    <>
      <PriceChart series={series} fuelLabel={fuelLabel} />

      {history.length > 0 && (
        <details className="max-w-xl">
          <summary className="cursor-pointer text-sm text-accent">Ver los cambios de precio</summary>
          <table className="mt-2 w-full text-sm">
            <caption className="sr-only">Cambios de precio de {fuelLabel}</caption>
            <thead>
              <tr className="border-b border-line text-left text-muted">
                <th scope="col" className="py-1 font-medium">
                  Desde el
                </th>
                <th scope="col" className="py-1 text-right font-medium">
                  Precio
                </th>
              </tr>
            </thead>
            <tbody>
              {history.map((change) => (
                <tr key={change.date} className="border-b border-line">
                  <td className="py-1">{change.date.split("-").reverse().join("/")}</td>
                  <td className="py-1 text-right tabular-nums">{formatPrice(change.price)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
    </>
  );
}