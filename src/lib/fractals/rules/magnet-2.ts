import { BAILOUT_SQUARED, INSIDE, LOG_3, repeatCheck, smooth } from "../tools/escape.ts";
import { ONE, ZERO, add, divide, escaped, power, scale, square, times, type Point } from "../tools/points.ts";
import type { FractalRule } from "../types.ts";
import { LOG_MAGNET_EPSILON, MAGNET_EPSILON, magnetGpu } from "./magnet.ts";

/** Magnet, type 2: z -> ((z³ + 3(c-1)z + (c-1)(c-2)) / (3z² + 3(c-2)z + (c-1)(c-2) + 1))². Ends like type 1. */
export function magnet2(cx: number, cy: number, maxIterations: number): number {
  const kx = (cx - 1) * (cx - 2) - cy * cy;
  const ky = cy * (2 * cx - 3);
  let zx = 0;
  let zy = 0;
  const repeats = repeatCheck();
  for (let n = 0; n < maxIterations; n++) {
    const sx = zx * zx - zy * zy;
    const sy = 2 * zx * zy;
    const topX = sx * zx - sy * zy + 3 * ((cx - 1) * zx - cy * zy) + kx;
    const topY = sx * zy + sy * zx + 3 * ((cx - 1) * zy + cy * zx) + ky;
    const lowX = 3 * sx + 3 * ((cx - 2) * zx - cy * zy) + kx + 1;
    const lowY = 3 * sy + 3 * ((cx - 2) * zy + cy * zx) + ky;
    const low = lowX * lowX + lowY * lowY;
    if (low === 0) return n;
    const x = (topX * lowX + topY * lowY) / low;
    const y = (topY * lowX - topX * lowY) / low;
    zx = x * x - y * y;
    zy = 2 * x * y;
    const m = zx * zx + zy * zy;
    if (m > BAILOUT_SQUARED) return smooth(n, m, 2);
    const gap = Math.hypot(zx - 1, zy);
    if (gap < MAGNET_EPSILON) {
      // Each step cubes the gap here, near enough.
      return Math.max(0, n + 1 - Math.log(Math.log(Math.max(gap, 1e-16)) / LOG_MAGNET_EPSILON) / LOG_3);
    }
    if (repeats(n, zx, zy)) return INSIDE;
  }
  return INSIDE;
}

export const magnet2Rule: FractalRule = {
  value: magnet2,
  gpu: magnetGpu("3.0 * times(z, z + p) + square(p)", "times(square(z), z)", "3.0"),
  path([cx, cy]) {
    const c1: Point = [cx - 1, cy];
    const c2: Point = [cx - 2, cy];
    const both = times(c1, c2);
    return {
      start: ZERO, gone: escaped,
      step: (z) => square(divide(
        add(add(power(z, 3), scale(times(c1, z), 3)), both),
        add(add(add(scale(square(z), 3), scale(times(c2, z), 3)), both), ONE),
      )),
    };
  },
};
