import { describe, expect, it } from "vitest";
import { extractPlaces, normalizeStation, parseApiDate, parseDecimal, parsePrice } from "../../src/lib/parse.ts";
import fixture from "../fixtures/stations.json";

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

describe("normalizeStation", () => {
  const vigo = {
    "C.P.": "36202",
    "Dirección": "AVENIDA BEIRAMAR, 53",
    Horario: "L-D: 24H",
    Latitud: "42,233611",
    Localidad: "VIGO",
    "Longitud (WGS84)": "-8,733278",
    "Precio Gasoleo A": "1,789",
    "Precio Gasoleo Premium": "",
    "Precio Gasolina 95 E5": "1,589",
    "Precio Gasolina 98 E5": "1,779",
    "Rótulo": "REPSOL",
    IDEESS: "762",
    IDMunicipio: "5324",
  };

  it("maps a real record to our station shape", () => {
    expect(normalizeStation(vigo)).toEqual({
      id: "762",
      brand: "REPSOL",
      address: "AVENIDA BEIRAMAR, 53",
      locality: "VIGO",
      postalCode: "36202",
      municipalityId: "5324",
      latitude: 42.233611,
      longitude: -8.733278,
      openingHours: "L-D: 24H",
      prices: [
        { fuel: "gasoleo-a", price: 1.789 },
        { fuel: "gasolina-95", price: 1.589 },
        { fuel: "gasolina-98", price: 1.779 },
      ],
    });
  });

  it("skips stations without coordinates", () => {
    expect(normalizeStation({ ...vigo, Latitud: "" })).toBeNull();
  });

  it("normalizes every station in the saved API response", () => {
    const stations = fixture.ListaEESSPrecio.map(normalizeStation);

    expect(stations).not.toContain(null);
    for (const station of stations) {
      for (const { price } of station?.prices ?? []) {
        expect(price).toBeGreaterThan(0.5);
        expect(price).toBeLessThan(3);
      }
    }
  });
});

describe("parseApiDate", () => {
  it("turns the API date into an ISO date", () => {
    expect(parseApiDate("13/12/2026 22:06:24")).toBe("2026-12-13");
    expect(parseApiDate("12/12/2026")).toBe("2026-12-12");
  });

  it("fails on an unexpected format", () => {
    expect(() => parseApiDate("2026-12-13")).toThrow("Unexpected date format");
  });
});

describe("extractPlaces", () => {
  it("collects each province and municipality once", () => {
    const vigo = { IDProvincia: "36", Provincia: "PONTEVEDRA", IDMunicipio: "5324", Municipio: "Vigo" };
    const { provinces, municipalities } = extractPlaces([vigo, vigo]);

    expect(provinces).toEqual(new Map([["36", "PONTEVEDRA"]]));
    expect(municipalities).toEqual(new Map([["5324", { provinceId: "36", name: "Vigo" }]]));
  });

  it("finds the three provinces of the saved API response", () => {
    const { provinces, municipalities } = extractPlaces(fixture.ListaEESSPrecio);

    expect([...provinces.keys()].sort()).toEqual(["15", "28", "36"]);
    for (const municipality of municipalities.values()) {
      expect(provinces.has(municipality.provinceId)).toBe(true);
    }
  });
});