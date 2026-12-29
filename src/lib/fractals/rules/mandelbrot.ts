import { BAILOUT_SQUARED, INSIDE, smooth } from "../tools/escape.ts";
import { ZERO, add, escaped, square } from "../tools/points.ts";
import type { FractalRule } from "../types.ts";

/** z -> z² + c, starting from z. Used by the Mandelbrot and Julia sets. */
export function quadratic(
  zx: number,
  zy: number,
  cx: number,
  cy: number,
  maxIterations: number,
): number {
  let savedX = zx;
  let savedY = zy;
  let nextSave = 8;
  for (let n = 0; n < maxIterations; n++) {
    const x = zx * zx - zy * zy + cx;
    zy = 2 * zx * zy + cy;
    zx = x;
    const m = zx * zx + zy * zy;
    if (m > BAILOUT_SQUARED) return smooth(n, m, 2);
    // An orbit that lands exactly on an earlier value repeats for ever.
    if (zx === savedX && zy === savedY) return INSIDE;
    if (n === nextSave) {
      savedX = zx;
      savedY = zy;
      nextSave *= 2;
    }
  }
  return INSIDE;
}

export function mandelbrot(cx: number, cy: number, maxIterations: number): number {
  // The main cardioid and the period-2 disc never escape, so skip the loop.
  const y2 = cy * cy;
  const q = (cx - 0.25) * (cx - 0.25) + y2;
  if (q * (q + (cx - 0.25)) <= 0.25 * y2) return INSIDE;
  if ((cx + 1) * (cx + 1) + y2 <= 0.0625) return INSIDE;
  return quadratic(0, 0, cx, cy, maxIterations);
}

/** For the drawings that explain it: the first points z0, z1, z2... visited under z -> z² + c from 0. */
export function orbit(cx: number, cy: number, steps: number): Array<[number, number]> {
  const points: Array<[number, number]> = [[0, 0]];
  let zx = 0;
  let zy = 0;
  for (let n = 0; n < steps; n++) {
    const x = zx * zx - zy * zy + cx;
    zy = 2 * zx * zy + cy;
    zx = x;
    points.push([zx, zy]);
    if (zx * zx + zy * zy > 16) break;
  }
  return points;
}

/** Teardrop uses it too. */
export const MANDELBROT_GPU = `
float mandelbrot(vec2 c) {
  float y2 = c.y * c.y;
  float a = c.x - 0.25;
  float q = a * a + y2;
  if (q * (q + a) <= 0.25 * y2) return INSIDE;
  if ((c.x + 1.0) * (c.x + 1.0) + y2 <= 0.0625) return INSIDE;
  vec2 z = vec2(0.0);
  vec2 saved = z;
  int next = 8;
  for (int n = 0; n < uLimit; n++) {
    z = square(z) + c;
    if (gone(z)) return smoothly(n, z, 2.0);
    if (z == saved) return INSIDE;
    if (n == next) { saved = z; next *= 2; }
  }
  return INSIDE;
}
`;

export const mandelbrotRule: FractalRule = {
  value: mandelbrot,
  gpu: `${MANDELBROT_GPU} float value(vec2 p) { return mandelbrot(p); }`,
  path: (c) => ({ start: ZERO, gone: escaped, step: (z) => add(square(z), c) }),
};
