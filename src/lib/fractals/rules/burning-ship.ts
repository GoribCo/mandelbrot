import { BAILOUT_SQUARED, INSIDE, smooth } from "../tools/escape.ts";
import { escaping } from "../tools/glsl.ts";
import { ZERO, escaped } from "../tools/points.ts";
import type { FractalRule } from "../types.ts";

/**
 * z -> (|Re z| + i|Im z|)² + c, mirrored top to bottom. The mirror image is the
 * usual way to show it: the ship floats upright while the imaginary axis points up.
 */
export function burningShip(cx: number, cy: number, maxIterations: number): number {
  let zx = 0;
  let zy = 0;
  for (let n = 0; n < maxIterations; n++) {
    const x = zx * zx - zy * zy + cx;
    zy = -2 * Math.abs(zx * zy) + cy;
    zx = x;
    const m = zx * zx + zy * zy;
    if (m > BAILOUT_SQUARED) return smooth(n, m, 2);
  }
  return INSIDE;
}

export const burningShipRule: FractalRule = {
  value: burningShip,
  gpu: escaping("z = square(z); z = vec2(z.x, -abs(z.y)) + p;"),
  path: ([cx, cy]) => ({ start: ZERO, gone: escaped, step: ([x, y]) => [x * x - y * y + cx, -2 * Math.abs(x * y) + cy] }),
};
