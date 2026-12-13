export function parseDecimal(value: string | undefined): number | null {
  const text = value?.trim();
  if (!text) return null;

  const number = Number(text.replace(",", "."));
  return Number.isFinite(number) ? number : null;
}

// An empty string means the station doesn't sell that fuel.
export function parsePrice(value: string | undefined): number | null {
  const price = parseDecimal(value);
  return price !== null && price > 0 ? price : null;
}