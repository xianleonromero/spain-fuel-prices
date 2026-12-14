import { describe, expect, it } from "vitest";
import { parseSearchParams } from "../../src/lib/search-params.ts";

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