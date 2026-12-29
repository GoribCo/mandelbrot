import { BAILOUT_SQUARED, INSIDE, smooth } from "../tools/escape.ts";
import { escaping } from "../tools/glsl.ts";
import { ZERO, add, escaped, power } from "../tools/points.ts";
import type { FractalRule } from "../types.ts";

/** z -> z^power + c, for a whole power of 2 or more. */
export function multibrot(
  cx: number,
  cy: number,
  power: number,
  maxIterations: number,
): number {
  let zx = 0;
  let zy = 0;
  for (let n = 0; n < maxIterations; n++) {
    let px = zx;
    let py = zy;
    for (let k = 1; k < power; k++) {
      const x = px * zx - py * zy;
      py = px * zy + py * zx;
      px = x;
    }
    zx = px + cx;
    zy = py + cy;
    const m = zx * zx + zy * zy;
    if (m > BAILOUT_SQUARED) return smooth(n, m, power);
  }
  return INSIDE;
}

export const multibrotRule: FractalRule = {
  value: (x, y, maxIterations, params) => multibrot(x, y, params.power, maxIterations),
  gpu: escaping("z = power(z, uPower) + p;", { grows: "float(uPower)" }),
  path: (c, params) => ({ start: ZERO, gone: escaped, step: (z) => add(power(z, params.power), c) }),
};
