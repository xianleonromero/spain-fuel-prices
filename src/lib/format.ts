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