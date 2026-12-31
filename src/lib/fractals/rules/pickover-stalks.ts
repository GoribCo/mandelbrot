import { constantOf, add, escaped, square } from "../tools/points.ts";
import { TRAP_LIMIT_SQUARED, trapGpu, trapValue, trapWeight } from "../tools/trap.ts";
import type { FractalRule } from "../types.ts";

/** z -> z² + c, starting from z, coloured by how near the orbit comes to either axis. There is no land. */
export function pickoverStalks(zx: number, zy: number, cx: number, cy: number, maxIterations: number, zoom = 1): number {
  let least = Infinity;
  for (let n = 0; n < maxIterations; n++) {
    const x = zx * zx - zy * zy + cx;
    zy = 2 * zx * zy + cy;
    zx = x;
    least = Math.min(least, Math.min(Math.abs(zx), Math.abs(zy)) / trapWeight(n, zoom));
    if (zx * zx + zy * zy > TRAP_LIMIT_SQUARED) break;
  }
  return trapValue(least);
}

export const pickoverStalksRule: FractalRule = {
  value: (x, y, maxIterations, { juliaRe, juliaIm }, zoom) => pickoverStalks(x, y, juliaRe, juliaIm, maxIterations, zoom),
  gpu: trapGpu("min(abs(z.x), abs(z.y))"),
  path: (point, params) => ({ start: point, gone: escaped, step: (z) => add(square(z), constantOf(params)) }),
};
