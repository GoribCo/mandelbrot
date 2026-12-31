import { BAILOUT_SQUARED, INSIDE, repeatCheck, smooth } from "../tools/escape.ts";
import { escaping } from "../tools/glsl.ts";
import { add, constantOf, divide, escaped, square } from "../tools/points.ts";
import type { FractalRule } from "../types.ts";

/** z -> z² + c/z, starting from z. Points near zero are thrown outwards, and leave like those far away. */
export function cellColony(zx: number, zy: number, cx: number, cy: number, maxIterations: number): number {
  const repeats = repeatCheck();
  for (let n = 0; n < maxIterations; n++) {
    const m = zx * zx + zy * zy;
    if (m === 0) return n;
    const x = zx * zx - zy * zy + (cx * zx + cy * zy) / m;
    zy = 2 * zx * zy + (cy * zx - cx * zy) / m;
    zx = x;
    const size = zx * zx + zy * zy;
    if (size > BAILOUT_SQUARED) return smooth(n, Math.min(size, 1e300), 2);
    if (repeats(n, zx, zy)) return INSIDE;
  }
  return INSIDE;
}

export const cellColonyRule: FractalRule = {
  value: (x, y, maxIterations, { juliaRe, juliaIm }) => cellColony(x, y, juliaRe, juliaIm, maxIterations),
  gpu: escaping("if (z == vec2(0.0)) return float(n); z = square(z) + times(uConstant, inverse_(z));", { start: "vec2 z = p;" }),
  path: (point, params) => ({ start: point, gone: escaped, step: (z) => add(square(z), divide(constantOf(params), z)) }),
};
