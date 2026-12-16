import { describe, expect, it } from "vitest";
import { formatDateTime, formatDifference, formatPlaceName, formatPrice, formatShortDate, formatDistance, formatCount } from "../../src/lib/format.ts";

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

describe("formatShortDate", () => {
  it("shows the day and a short month", () => {
    expect(formatShortDate("2026-11-15")).toBe("15 nov");
  });
});

describe("formatDateTime", () => {
  it("uses Spanish time even when the date is stored in UTC", () => {
    const text = formatDateTime(new Date("2026-12-14T20:05:00Z"));

    expect(text).toContain("14 de diciembre");
    expect(text).toContain("21:05");
  });
});

describe("formatDistance", () => {
  it("uses a comma and at most one decimal", () => {
    expect(formatDistance(2.345)).toBe("2,3 km");
    expect(formatDistance(8)).toBe("8 km");
  });
});

describe("formatCount", () => {
  it("groups thousands only from five digits, as Spanish does", () => {
    expect(formatCount(9500)).toBe("9500");
    expect(formatCount(12345)).toBe("12.345");
  });
});