export type Point = {
  x: number;
  y: number;
};

// Maps a value from the data range to a position on the screen.
export function scaleLinear([d0, d1]: [number, number], [r0, r1]: [number, number]) {
  // If every price is the same we can't divide by zero, so the line goes in the middle.
  if (d0 === d1) return () => (r0 + r1) / 2;

  return (value: number) => r0 + ((value - d0) * (r1 - r0)) / (d1 - d0);
}

function round(value: number) {
  return Math.round(value * 10) / 10;
}

// Prices jump from one day to the next, so we draw steps instead of slopes.
export function stepPath(points: Point[]) {
  if (points.length === 0) return "";

  const [first, ...rest] = points;
  return `M${round(first.x)},${round(first.y)}` + rest.map((p) => `H${round(p.x)}V${round(p.y)}`).join("");
}