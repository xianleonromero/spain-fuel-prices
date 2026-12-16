import { describe, expect, it } from "vitest";
import { parseSearchParams, parseStationParams, parseNearbyParams } from "../../src/lib/search-params.ts";
describe("parseSearchParams", () => {
  it("reads a valid search", () => {
    expect(parseSearchParams({ municipio: "5324", combustible: "gasolina-95" })).toEqual({
      municipalityId: "5324",
      fuel: "gasolina-95",
    });
  });

  it("uses Gasóleo A when no fuel is given", () => {
    expect(parseSearchParams({ municipio: "5324" })).toEqual({
      municipalityId: "5324",
      fuel: "gasoleo-a",
    });
  });

  it("takes the first value when a parameter is repeated", () => {
    expect(parseSearchParams({ municipio: ["5324", "2148"] })?.municipalityId).toBe("5324");
  });

  it("rejects a missing or malformed municipality", () => {
    expect(parseSearchParams({})).toBeNull();
    expect(parseSearchParams({ municipio: "vigo" })).toBeNull();
    expect(parseSearchParams({ municipio: "5324; DROP TABLE stations" })).toBeNull();
  });

  it("rejects an unknown fuel", () => {
    expect(parseSearchParams({ municipio: "5324", combustible: "diesel" })).toBeNull();
  });
});

describe("parseStationParams", () => {
  it("reads the fuel and the period", () => {
    expect(parseStationParams({ combustible: "gasolina-95", dias: "90" })).toEqual({
      fuel: "gasolina-95",
      days: 90,
    });
  });

  it("falls back to 30 days and no fuel", () => {
    expect(parseStationParams({})).toEqual({ fuel: null, days: 30 });
    expect(parseStationParams({ combustible: "diesel", dias: "365" })).toEqual({
      fuel: null,
      days: 30,
    });
  });
});

describe("parseNearbyParams", () => {
  it("reads the position and the fuel", () => {
    expect(
      parseNearbyParams(new URLSearchParams("lat=42.241&lng=-8.721&combustible=gasolina-95")),
    ).toEqual({ center: { latitude: 42.241, longitude: -8.721 }, fuel: "gasolina-95" });
  });

  it("uses Gasóleo A when no fuel is given", () => {
    expect(parseNearbyParams(new URLSearchParams("lat=42.241&lng=-8.721"))?.fuel).toBe("gasoleo-a");
  });

  it("rejects missing, malformed or impossible coordinates", () => {
    expect(parseNearbyParams(new URLSearchParams("lat=42.241"))).toBeNull();
    expect(parseNearbyParams(new URLSearchParams("lat=abc&lng=-8.721"))).toBeNull();
    expect(parseNearbyParams(new URLSearchParams("lat=95&lng=-8.721"))).toBeNull();
    expect(parseNearbyParams(new URLSearchParams("lat=1e3&lng=-8.721"))).toBeNull();
  });
});