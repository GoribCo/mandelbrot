import { BAILOUT_SQUARED, INSIDE, smooth } from "../tools/escape.ts";
import { escaping } from "../tools/glsl.ts";
import { ZERO, escaped } from "../tools/points.ts";
import type { FractalRule } from "../types.ts";

/** z -> |Re z²| + i Im z² + c */
export function celtic(cx: number, cy: number, maxIterations: number): number {
  let zx = 0;
  let zy = 0;
  for (let n = 0; n < maxIterations; n++) {
    const x = Math.abs(zx * zx - zy * zy) + cx;
    zy = 2 * zx * zy + cy;
    zx = x;
    const m = zx * zx + zy * zy;
    if (m > BAILOUT_SQUARED) return smooth(n, m, 2);
  }
  return INSIDE;
}

export const celticRule: FractalRule = {
  value: celtic,
  gpu: escaping("z = square(z); z = vec2(abs(z.x), z.y) + p;"),
  path: ([cx, cy]) => ({ start: ZERO, gone: escaped, step: ([x, y]) => [Math.abs(x * x - y * y) + cx, 2 * x * y + cy] }),
};
