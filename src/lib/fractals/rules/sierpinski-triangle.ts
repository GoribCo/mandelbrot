import { INSIDE } from "../tools/escape.ts";
import { HALF_ROOT_3, shade } from "../tools/shapes.ts";
import type { FractalRule } from "../types.ts";

/** Sierpinski triangle with corners 1 from the centre. The value is the size order of the hole a point is in. */
export function triangle(x: number, y: number, maxLevels: number): number {
  // How near the point is to each corner, from 0 on the far side to 1 at the corner. They add up to 1.
  let a = (1 + 2 * y) / 3;
  let b = (1 - y + 2 * HALF_ROOT_3 * x) / 3;
  let c = (1 - y - 2 * HALF_ROOT_3 * x) / 3;
  const low = Math.min(a, b, c);
  if (low < 0) return shade(0, 1 / (1 - 3 * low));
  for (let n = 1; n <= maxLevels; n++) {
    const high = Math.max(a, b, c);
    if (high < 0.5) return shade(n, 6 * high - 2);
    a = a >= 0.5 ? 2 * a - 1 : 2 * a;
    b = b >= 0.5 ? 2 * b - 1 : 2 * b;
    c = c >= 0.5 ? 2 * c - 1 : 2 * c;
  }
  return INSIDE;
}

export const triangleRule: FractalRule = {
  value: triangle,
};
