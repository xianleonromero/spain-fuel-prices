import { describe, expect, it } from "vitest";
import { boundingBox, distanceKm } from "../../src/lib/geo.ts";

const vigo = { latitude: 42.2406, longitude: -8.7207 };
const madrid = { latitude: 40.4168, longitude: -3.7038 };
const barcelona = { latitude: 41.3874, longitude: 2.1686 };

describe("distanceKm", () => {
  it("is zero for the same point", () => {
    expect(distanceKm(vigo, vigo)).toBe(0);
  });

  it("matches the known distance between Madrid and Barcelona (about 505 km)", () => {
    expect(distanceKm(madrid, barcelona)).toBeGreaterThan(500);
    expect(distanceKm(madrid, barcelona)).toBeLessThan(510);
  });

  it("gives the same result in both directions", () => {
    expect(distanceKm(madrid, vigo)).toBeCloseTo(distanceKm(vigo, madrid), 9);
  });
});

describe("boundingBox", () => {
  it("contains a point 10 km north and one 10 km east", () => {
    const box = boundingBox(vigo, 10);
    const north = { latitude: vigo.latitude + 10 / 111.2, longitude: vigo.longitude };
    const east = { latitude: vigo.latitude, longitude: vigo.longitude + 10 / (111.2 * Math.cos((vigo.latitude * Math.PI) / 180)) };

    expect(distanceKm(vigo, north)).toBeCloseTo(10, 0);
    expect(north.latitude).toBeLessThanOrEqual(box.maxLat);
    expect(east.longitude).toBeLessThanOrEqual(box.maxLng);
  });

  it("is wider in longitude than in latitude away from the equator", () => {
    const box = boundingBox(vigo, 10);

    expect(box.maxLng - box.minLng).toBeGreaterThan(box.maxLat - box.minLat);
  });
});