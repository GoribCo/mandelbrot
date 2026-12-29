import { INSIDE } from "../tools/escape.ts";
import { shade } from "../tools/shapes.ts";
import type { FractalRule } from "../types.ts";

/** Sierpinski carpet on the square from -1 to 1. The value is the size order of the hole a point is in. */
export function carpet(x: number, y: number, maxLevels: number): number {
  const reach = Math.max(Math.abs(x), Math.abs(y));
  if (reach > 1) return shade(0, 1 / reach);
  let u = Math.abs(x);
  let v = Math.abs(y);
  for (let n = 1; n <= maxLevels; n++) {
    // u and v are distances from the middle of a square of half-width 1.
    if (u < 1 / 3 && v < 1 / 3) return shade(n, 3 * Math.max(u, v));
    u = Math.abs(u < 1 / 3 ? 3 * u : 3 * u - 2);
    v = Math.abs(v < 1 / 3 ? 3 * v : 3 * v - 2);
  }
  return INSIDE;
}

export const carpetRule: FractalRule = {
  value: carpet,
};
