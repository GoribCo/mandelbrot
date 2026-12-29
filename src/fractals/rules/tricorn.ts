import { BAILOUT_SQUARED, INSIDE, smooth } from "../tools/escape.ts";
import { escaping } from "../tools/glsl.ts";
import { ZERO, escaped } from "../tools/points.ts";
import type { FractalRule } from "../types.ts";

/** z -> conj(z)² + c */
export function tricorn(cx: number, cy: number, maxIterations: number): number {
  let zx = 0;
  let zy = 0;
  for (let n = 0; n < maxIterations; n++) {
    const x = zx * zx - zy * zy + cx;
    zy = -2 * zx * zy + cy;
    zx = x;
    const m = zx * zx + zy * zy;
    if (m > BAILOUT_SQUARED) return smooth(n, m, 2);
  }
  return INSIDE;
}

export const tricornRule: FractalRule = {
  value: tricorn,
  gpu: escaping("z = square(z); z = vec2(z.x, -z.y) + p;"),
  path: ([cx, cy]) => ({ start: ZERO, gone: escaped, step: ([x, y]) => [x * x - y * y + cx, -2 * x * y + cy] }),
};
