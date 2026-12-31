import { BAILOUT_SQUARED, INSIDE, smooth } from "../tools/escape.ts";
import { orbit } from "../tools/glsl.ts";
import { ZERO, add, divide, escaped, scale, square } from "../tools/points.ts";
import type { FractalRule } from "../types.ts";

/** How close to 1 an orbit must get to count as settled there. */
export const MAGNET_EPSILON = 1e-4;
export const LOG_MAGNET_EPSILON = Math.log(MAGNET_EPSILON);

/**
 * Magnet, type 1: z -> ((z² + c - 1) / (2z + c - 2))². Orbits that escape and
 * orbits that settle on 1 both count as water, since those are the two states of the magnet. The rest is inside.
 * Starts from 0, or from any z for the Julia sets.
 */
export function magnet(cx: number, cy: number, maxIterations: number, zx = 0, zy = 0): number {
  let savedX = NaN;
  let savedY = NaN;
  let nextSave = 16;
  for (let n = 0; n < maxIterations; n++) {
    const topX = zx * zx - zy * zy + cx - 1;
    const topY = 2 * zx * zy + cy;
    const lowX = 2 * zx + cx - 2;
    const lowY = 2 * zy + cy;
    const low = lowX * lowX + lowY * lowY;
    if (low === 0) return n;
    const x = (topX * lowX + topY * lowY) / low;
    const y = (topY * lowX - topX * lowY) / low;
    zx = x * x - y * y;
    zy = 2 * x * y;
    const m = zx * zx + zy * zy;
    if (m > BAILOUT_SQUARED) return smooth(n, m, 2);
    const gap = Math.hypot(zx - 1, zy);
    // Each step squares the gap, near enough, which keeps this value smooth.
    if (gap < MAGNET_EPSILON) {
      return Math.max(0, n + 1 - Math.log2(Math.log(Math.max(gap, 1e-16)) / LOG_MAGNET_EPSILON));
    }
    if (zx === savedX && zy === savedY) return INSIDE;
    if (n === nextSave) {
      savedX = zx;
      savedY = zy;
      nextSave *= 2;
    }
  }
  return INSIDE;
}

/** Type 1 and 2 of Magnet, and its Julia sets. They follow u = z - 1, as they must tell how near z is to 1. */
export const magnetGpu = (toLow: string, top: string, grows: string, start = "vec2(-1.0, 0.0)") => orbit(`vec2 z = ${start};`, `
    vec2 low = ${toLow};
    if (low == vec2(0.0)) return float(n);
    vec2 w = times(${top}, inverse_(low));
    z = times(w, w + vec2(2.0, 0.0));
    if (gone(z + vec2(1.0, 0.0))) return smoothly(n, z + vec2(1.0, 0.0), 2.0);
    float gap = length(z);
    if (gap < 1e-4) return max(0.0, float(n + 1) - log(log(max(gap, 1e-16)) / log(1e-4)) / log(${grows}));`);

export const magnetRule: FractalRule = {
  value: (x, y, maxIterations) => magnet(x, y, maxIterations),
  gpu: magnetGpu("2.0 * z + p", "square(z)", "2.0"),
  path: ([cx, cy]) => ({
    start: ZERO, gone: escaped,
    step: (z) => square(divide(add(square(z), [cx - 1, cy]), add(scale(z, 2), [cx - 2, cy]))),
  }),
};
