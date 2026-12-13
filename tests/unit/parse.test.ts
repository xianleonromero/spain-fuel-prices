import { describe, expect, it } from "vitest";
import { parseDecimal, parsePrice } from "../../src/lib/parse.ts";

describe("parsePrice", () => {
  it("reads prices with a comma as decimal separator", () => {
    expect(parsePrice("1,459")).toBe(1.459);
  });

  it("returns null when the station doesn't sell the fuel", () => {
    expect(parsePrice("")).toBeNull();
    expect(parsePrice("   ")).toBeNull();
    expect(parsePrice(undefined)).toBeNull();
  });

  it("returns null for zero or invalid values", () => {
    expect(parsePrice("0,000")).toBeNull();
    expect(parsePrice("abc")).toBeNull();
  });
});

describe("parseDecimal", () => {
  it("reads negative coordinates", () => {
    expect(parseDecimal("-8,733278")).toBe(-8.733278);
  });
});