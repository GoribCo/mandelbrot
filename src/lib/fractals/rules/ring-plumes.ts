import { constantOf, add, escaped, square } from "../tools/points.ts";
import { TRAP_LIMIT_SQUARED, trapGpu, trapValue, trapWeight } from "../tools/trap.ts";
import type { FractalRule } from "../types.ts";

/** Radius of the ring around zero. */
const RING = 0.4;

/** z -> z² + c, starting from z, coloured by how near the orbit comes to a ring around zero. There is no land. */
export function ringPlumes(zx: number, zy: number, cx: number, cy: number, maxIterations: number, zoom = 1): number {
  let least = Infinity;
  for (let n = 0; n < maxIterations; n++) {
    const x = zx * zx - zy * zy + cx;
    zy = 2 * zx * zy + cy;
    zx = x;
    const size = zx * zx + zy * zy;
    least = Math.min(least, Math.abs(Math.sqrt(size) - RING) / trapWeight(n, zoom));
    if (size > TRAP_LIMIT_SQUARED) break;
  }
  return trapValue(least);
}

export const ringPlumesRule: FractalRule = {
  value: (x, y, maxIterations, { juliaRe, juliaIm }, zoom) => ringPlumes(x, y, juliaRe, juliaIm, maxIterations, zoom),
  gpu: trapGpu(`abs(length(z) - ${RING})`),
  path: (point, params) => ({ start: point, gone: escaped, step: (z) => add(square(z), constantOf(params)) }),
};
