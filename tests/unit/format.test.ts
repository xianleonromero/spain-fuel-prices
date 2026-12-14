import { describe, expect, it } from "vitest";
import { formatDifference, formatPlaceName, formatPrice } from "../../src/lib/format.ts";

// Intl puts a non-breaking space (\u00a0) between the number and the euro sign.
describe("formatPrice", () => {
  it("uses a comma and three decimals", () => {
    expect(formatPrice(1.575)).toBe("1,575\u00a0€");
    expect(formatPrice(1.5)).toBe("1,500\u00a0€");
  });
});

describe("formatDifference", () => {
  it("says whether the price is above or below the average", () => {
    expect(formatDifference(0.032)).toBe("+0,032\u00a0€ más caro");
    expect(formatDifference(-0.015)).toBe("-0,015\u00a0€ más barato");
    expect(formatDifference(0)).toBe("En la media");
  });
});

describe("formatPlaceName", () => {
  it("turns capitals into normal case", () => {
    expect(formatPlaceName("PONTEVEDRA")).toBe("Pontevedra");
    expect(formatPlaceName("CORUÑA (A)")).toBe("Coruña (A)");
    expect(formatPlaceName("PALMAS (LAS)")).toBe("Palmas (Las)");
  });

  it("keeps short joining words in lower case", () => {
    expect(formatPlaceName("SANTA CRUZ DE TENERIFE")).toBe("Santa Cruz de Tenerife");
  });

  it("capitalizes after a slash", () => {
    expect(formatPlaceName("ARABA/ÁLAVA")).toBe("Araba/Álava");
    expect(formatPlaceName("VALENCIA / VALÈNCIA")).toBe("Valencia / València");
  });
});