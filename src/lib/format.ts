const priceFormat = new Intl.NumberFormat("es-ES", {
  style: "currency",
  currency: "EUR",
  minimumFractionDigits: 3,
  maximumFractionDigits: 3,
});

const differenceFormat = new Intl.NumberFormat("es-ES", {
  style: "currency",
  currency: "EUR",
  minimumFractionDigits: 3,
  maximumFractionDigits: 3,
  signDisplay: "exceptZero",
});

export function formatPrice(price: number) {
  return priceFormat.format(price);
}

// The text says it too, so the meaning doesn't depend on the colour.
export function formatDifference(difference: number) {
  if (difference > 0) return `${differenceFormat.format(difference)} más caro`;
  if (difference < 0) return `${differenceFormat.format(difference)} más barato`;
  return "En la media";
}

const SMALL_WORDS = new Set(["de", "del", "el", "la", "las", "los", "y"]);

// The API sends province names in capitals: "CORUÑA (A)" -> "Coruña (A)".
export function formatPlaceName(name: string) {
  return name
    .toLocaleLowerCase("es")
    .replace(/(^|[\s(/-])(\p{L}+)/gu, (match, before: string, word: string, offset: number) => {
      const keepLower = offset > 0 && before !== "(" && SMALL_WORDS.has(word);
      return before + (keepLower ? word : word[0].toLocaleUpperCase("es") + word.slice(1));
    });
}

// "2026-11-15" -> "15 nov". The date is read in UTC so it never moves to the day before.
const shortDateFormat = new Intl.DateTimeFormat("es-ES", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

export function formatShortDate(date: string) {
  return shortDateFormat.format(new Date(`${date}T00:00:00Z`));
}

const dateTimeFormat = new Intl.DateTimeFormat("es-ES", {
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Madrid",
});

export function formatDateTime(date: Date) {
  return dateTimeFormat.format(date);
}

const distanceFormat = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 1 });

export function formatDistance(km: number) {
  return `${distanceFormat.format(km)} km`;
}

const countFormat = new Intl.NumberFormat("es-ES");

// Spanish only groups thousands from five digits: 9500 -> "9500", 12345 -> "12.345".
export function formatCount(count: number) {
  return countFormat.format(count);
}