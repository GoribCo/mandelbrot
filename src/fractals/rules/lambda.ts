import { BAILOUT_SQUARED, INSIDE, repeatCheck, smooth } from "../tools/escape.ts";
import { escaping } from "../tools/glsl.ts";
import { add, escaped, scale, square, times } from "../tools/points.ts";
import type { FractalRule } from "../types.ts";

/** Lambda: z -> l z (1 - z) from 1/2, the only point where the formula turns back. */
export function lambda(lx: number, ly: number, maxIterations: number): number {
  let zx = 0.5;
  let zy = 0;
  const repeats = repeatCheck();
  for (let n = 0; n < maxIterations; n++) {
    const x = zx - zx * zx + zy * zy;
    const y = zy - 2 * zx * zy;
    zx = lx * x - ly * y;
    zy = lx * y + ly * x;
    const m = zx * zx + zy * zy;
    if (m > BAILOUT_SQUARED) return smooth(n, m, 2);
    if (repeats(n, zx, zy)) return INSIDE;
  }
  return INSIDE;
}

export const lambdaRule: FractalRule = {
  value: lambda,
  gpu: escaping("z = times(p, z - square(z));", { start: "vec2 z = vec2(0.5, 0.0);" }),
  path: (l) => ({ start: [0.5, 0], gone: escaped, step: (z) => times(l, add(z, scale(square(z), -1))) }),
};
