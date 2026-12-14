import { describe, expect, it } from "vitest";
import { addDays, buildDailySeries } from "../../src/lib/series.ts";

describe("addDays", () => {
  it("moves across months and years", () => {
    expect(addDays("2026-11-30", 1)).toBe("2026-12-01");
    expect(addDays("2027-01-01", -1)).toBe("2026-12-31");
  });

  it("doesn't skip a day when the clocks change", () => {
    expect(addDays("2026-10-24", 1)).toBe("2026-10-25");
    expect(addDays("2026-10-25", 1)).toBe("2026-10-26");
  });
});

describe("buildDailySeries", () => {
  it("returns one point per day, ending on the given date", () => {
    const series = buildDailySeries([], "2026-12-14", 30);

    expect(series).toHaveLength(30);
    expect(series[0].date).toBe("2026-11-15");
    expect(series[29].date).toBe("2026-12-14");
  });

  it("repeats the last known price on days without changes", () => {
    const series = buildDailySeries(
      [
        { date: "2026-12-10", price: 1.8 },
        { date: "2026-12-13", price: 1.75 },
      ],
      "2026-12-14",
      5,
    );

    expect(series).toEqual([
      { date: "2026-12-10", price: 1.8 },
      { date: "2026-12-11", price: 1.8 },
      { date: "2026-12-12", price: 1.8 },
      { date: "2026-12-13", price: 1.75 },
      { date: "2026-12-14", price: 1.75 },
    ]);
  });

  it("starts with the price set before the period began", () => {
    const series = buildDailySeries([{ date: "2026-10-01", price: 1.9 }], "2026-12-14", 3);

    expect(series.map((point) => point.price)).toEqual([1.9, 1.9, 1.9]);
  });

  it("leaves days before the first known price empty", () => {
    const series = buildDailySeries([{ date: "2026-12-13", price: 1.7 }], "2026-12-14", 3);

    expect(series.map((point) => point.price)).toEqual([null, 1.7, 1.7]);
  });
});