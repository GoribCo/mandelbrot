import { BAILOUT_SQUARED, INSIDE, repeatCheck, smooth } from "../tools/escape.ts";
import { escaping } from "../tools/glsl.ts";
import { ZERO, escaped } from "../tools/points.ts";
import type { FractalRule } from "../types.ts";

/** Perpendicular Burning Ship: the Mandelbrot rule with only the imaginary part made positive. */
export function perpendicularShip(cx: number, cy: number, maxIterations: number): number {
  let zx = 0;
  let zy = 0;
  const repeats = repeatCheck();
  for (let n = 0; n < maxIterations; n++) {
    const x = zx * zx - zy * zy + cx;
    zy = 2 * zx * Math.abs(zy) + cy;
    zx = x;
    const m = zx * zx + zy * zy;
    if (m > BAILOUT_SQUARED) return smooth(n, m, 2);
    if (repeats(n, zx, zy)) return INSIDE;
  }
  return INSIDE;
}

export const perpendicularShipRule: FractalRule = {
  value: perpendicularShip,
  gpu: escaping("z = vec2((z.x + z.y) * (z.x - z.y), 2.0 * z.x * abs(z.y)) + p;"),
  path: ([cx, cy]) => ({ start: ZERO, gone: escaped, step: ([x, y]) => [x * x - y * y + cx, 2 * x * Math.abs(y) + cy] }),
};
