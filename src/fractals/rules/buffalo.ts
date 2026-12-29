import { BAILOUT_SQUARED, INSIDE, smooth } from "../tools/escape.ts";
import { escaping } from "../tools/glsl.ts";
import { ZERO, escaped } from "../tools/points.ts";
import type { FractalRule } from "../types.ts";

/** z -> |Re z²| + i|Im z²| + c, mirrored top to bottom like the Burning Ship. */
export function buffalo(cx: number, cy: number, maxIterations: number): number {
  let zx = 0;
  let zy = 0;
  for (let n = 0; n < maxIterations; n++) {
    const x = Math.abs(zx * zx - zy * zy) + cx;
    zy = -2 * Math.abs(zx * zy) + cy;
    zx = x;
    const m = zx * zx + zy * zy;
    if (m > BAILOUT_SQUARED) return smooth(n, m, 2);
  }
  return INSIDE;
}

export const buffaloRule: FractalRule = {
  value: buffalo,
  gpu: escaping("z = square(z); z = vec2(abs(z.x), -abs(z.y)) + p;"),
  path: ([cx, cy]) => ({ start: ZERO, gone: escaped, step: ([x, y]) => [Math.abs(x * x - y * y) + cx, -2 * Math.abs(x * y) + cy] }),
};
