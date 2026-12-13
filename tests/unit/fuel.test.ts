import { describe, expect, it } from "vitest";
import { FUELS, isFuelId } from "../../src/lib/fuel.ts";
import fixture from "../fixtures/stations.json";

describe("FUELS", () => {
  it("has the four fuels allowed by the database", () => {
    expect(FUELS.map((fuel) => fuel.id)).toEqual([
      "gasoleo-a",
      "gasolina-95",
      "gasolina-98",
      "gasoleo-premium",
    ]);
  });

  it("uses API fields that exist in a real response", () => {
    const fields = Object.keys(fixture.ListaEESSPrecio[0]);

    for (const fuel of FUELS) {
      expect(fields).toContain(fuel.apiField);
    }
  });
});

describe("isFuelId", () => {
  it("accepts known fuels", () => {
    expect(isFuelId("gasoleo-a")).toBe(true);
  });

  it("rejects anything else", () => {
    expect(isFuelId("diesel")).toBe(false);
    expect(isFuelId("")).toBe(false);
  });
});