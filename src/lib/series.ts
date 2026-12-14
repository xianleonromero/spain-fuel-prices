export type PricePoint = {
  date: string;
  price: number;
};

export type DailyPoint = {
  date: string;
  price: number | null;
};

// Dates are "YYYY-MM-DD" strings handled in UTC, so a daylight saving change never skips or repeats a day.
export function addDays(date: string, days: number) {
  const result = new Date(`${date}T00:00:00Z`);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
}

export function todayInSpain() {
  // The en-CA locale writes dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(new Date());
}

// The history only stores changes, so each day takes the last price known on or before it.
export function buildDailySeries(changes: PricePoint[], endDate: string, days: number): DailyPoint[] {
  const sorted = [...changes].sort((a, b) => a.date.localeCompare(b.date));
  const series: DailyPoint[] = [];
  let next = 0;
  let current: number | null = null;

  for (let offset = days - 1; offset >= 0; offset--) {
    const date = addDays(endDate, -offset);

    while (next < sorted.length && sorted[next].date <= date) {
      current = sorted[next].price;
      next++;
    }

    series.push({ date, price: current });
  }

  return series;
}