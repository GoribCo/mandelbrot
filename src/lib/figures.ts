/** The first steps of shapes built by rules, as SVG paths. No React, no DOM. */

const round = (value: number) => Number(value.toFixed(3));

/** The dark squares of the Sierpinski carpet, 27 units wide, each with a hair of space around it. */
export function carpetSquares(steps: number): { x: number; y: number; size: number }[] {
  let squares = [{ x: 0, y: 0, size: 27 }];
  for (let step = 0; step < steps; step++) {
    squares = squares.flatMap(({ x, y, size }) => {
      const part = size / 3;
      return [0, 1, 2].flatMap((row) => [0, 1, 2].flatMap((column) =>
        row === 1 && column === 1 ? [] : [{ x: x + column * part, y: y + row * part, size: part }]));
    });
  }
  return squares;
}

export function carpetPath(steps: number): string {
  return carpetSquares(steps).map(({ x, y, size }) => {
    const gap = Math.min(0.15, size * 0.04);
    const side = round(size - 2 * gap);
    return `M${round(x + gap)} ${round(y + gap)}h${side}v${side}h${-side}z`;
  }).join("");
}

/** Corners of the Koch snowflake around zero. Its first triangle has corners at distance 1. */
export function kochCorners(steps: number): [number, number][] {
  let corners = [90, 210, 330].map((degrees): [number, number] => [Math.cos((degrees * Math.PI) / 180), -Math.sin((degrees * Math.PI) / 180)]);
  for (let step = 0; step < steps; step++) {
    corners = corners.flatMap(([x, y], i) => {
      const [nextX, nextY] = corners[(i + 1) % corners.length];
      const [dx, dy] = [(nextX - x) / 3, (nextY - y) / 3];
      const [cos, sin] = [0.5, Math.sqrt(3) / 2];
      return [
        [x, y], [x + dx, y + dy],
        // The middle third, turned outwards by 60 degrees.
        [x + dx + dx * cos - dy * sin, y + dy + dx * sin + dy * cos],
        [x + 2 * dx, y + 2 * dy],
      ] as [number, number][];
    });
  }
  return corners;
}

export const kochPath = (steps: number) => `M${kochCorners(steps).map(([x, y]) => `${round(x)} ${round(y)}`).join("L")}Z`;
