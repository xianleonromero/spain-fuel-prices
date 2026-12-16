import { describe, expect, it } from "vitest";
import { scaleLinear, stepPath } from "../../src/lib/chart.ts";

describe("scaleLinear", () => {
  it("maps the data range onto the screen range", () => {
    const x = scaleLinear([0, 10], [100, 200]);

    expect(x(0)).toBe(100);
    expect(x(5)).toBe(150);
    expect(x(10)).toBe(200);
  });

  it("works with an inverted range, like the y axis of an SVG", () => {
    const y = scaleLinear([1.5, 2], [200, 0]);

    expect(y(1.5)).toBe(200);
    expect(y(2)).toBe(0);
  });

  it("puts a flat line in the middle", () => {
    const y = scaleLinear([1.8, 1.8], [200, 0]);

    expect(y(1.8)).toBe(100);
  });
});

describe("stepPath", () => {
  it("draws horizontal and then vertical segments", () => {
    expect(
      stepPath([
        { x: 0, y: 10 },
        { x: 5, y: 10 },
        { x: 10, y: 4 },
      ]),
    ).toBe("M0,10H5V10H10V4");
  });

  it("returns an empty path when there are no points", () => {
    expect(stepPath([])).toBe("");
  });
});