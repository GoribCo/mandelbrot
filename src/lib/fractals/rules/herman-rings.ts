import { BAILOUT_SQUARED, INSIDE, smooth } from "../tools/escape.ts";
import { orbit } from "../tools/glsl.ts";
import { constantOf, divide, escaped, square, times } from "../tools/points.ts";
import type { FractalRule } from "../types.ts";

/**
 * z -> c z² (z - 4) / (1 - 4z), starting from z. Points far away get away for good, and points near zero settle
 * there. What does neither is land: with c on the unit circle, that includes the rings that Herman found.
 */
export function hermanRings(zx: number, zy: number, cx: number, cy: number, maxIterations: number): number {
  // Far out a step is about c/4 z², and near zero -4c z². Seen like this, both only square the size.
  const size = cx * cx + cy * cy;
  const far = size / 16;
  const near = 16 * size;
  for (let n = 0; n < maxIterations; n++) {
    const px = zx * zx - zy * zy;
    const py = 2 * zx * zy;
    const qx = px * (zx - 4) - py * zy;
    const qy = px * zy + py * (zx - 4);
    const ux = cx * qx - cy * qy;
    const uy = cx * qy + cy * qx;
    const vx = 1 - 4 * zx;
    const vy = -4 * zy;
    const m = vx * vx + vy * vy;
    // Exactly at 1/4 it is thrown to infinity.
    if (m === 0) return n;
    zx = (ux * vx + uy * vy) / m;
    zy = (uy * vx - ux * vy) / m;
    const now = zx * zx + zy * zy;
    if (now * far > BAILOUT_SQUARED) return smooth(n, Math.min(now * far, 1e300), 2);
    if (now * near * BAILOUT_SQUARED < 1) return smooth(n, Math.min(1 / (now * near), 1e300), 2);
  }
  return INSIDE;
}

export const hermanRingsRule: FractalRule = {
  value: (x, y, maxIterations, { juliaRe, juliaIm }) => hermanRings(x, y, juliaRe, juliaIm, maxIterations),
  gpu: orbit("float size = length(uConstant); vec2 z = p; if (z == vec2(0.0)) return 0.0;", `
    z = times(times(uConstant, square(z)), times(z - vec2(4.0, 0.0), inverse_(vec2(1.0, 0.0) - 4.0 * z)));
    vec2 far = 0.25 * size * z;
    if (gone(far)) return smoothly(n, far, 2.0);
    if (z == vec2(0.0)) return float(n);
    vec2 near = inverse_(4.0 * size * z);
    if (gone(near)) return smoothly(n, near, 2.0);`),
  path: (point, params) => ({
    start: point, gone: escaped,
    step: (z) => times(constantOf(params), divide(times(square(z), [z[0] - 4, z[1]]), [1 - 4 * z[0], -4 * z[1]])),
  }),
};
