import { BAILOUT_SQUARED, INSIDE, repeatCheck, smooth } from "../tools/escape.ts";
import { escaping } from "../tools/glsl.ts";
import { add, constantOf, divide, escaped, power } from "../tools/points.ts";
import type { FractalRule } from "../types.ts";

/** McMullen: z -> z^power + l / z^power, starting from z. Points near zero are thrown outwards. */
export function mcmullen(zx: number, zy: number, lx: number, ly: number, power: number, maxIterations: number): number {
  const repeats = repeatCheck();
  for (let n = 0; n < maxIterations; n++) {
    let px = zx;
    let py = zy;
    for (let k = 1; k < power; k++) {
      const x = px * zx - py * zy;
      py = px * zy + py * zx;
      px = x;
    }
    const m = px * px + py * py;
    if (m === 0) return n;
    zx = px + (lx * px + ly * py) / m;
    zy = py + (ly * px - lx * py) / m;
    const size = zx * zx + zy * zy;
    if (size > BAILOUT_SQUARED) return smooth(n, Math.min(size, 1e300), power);
    if (repeats(n, zx, zy)) return INSIDE;
  }
  return INSIDE;
}

export const mcmullenRule: FractalRule = {
  value: (x, y, maxIterations, { juliaRe, juliaIm, power: n }) => mcmullen(x, y, juliaRe, juliaIm, n, maxIterations),
  gpu: escaping("vec2 q = power(z, uPower); if (q == vec2(0.0)) return float(n); z = q + times(uConstant, inverse_(q));",
    { start: "vec2 z = p;", grows: "float(uPower)" }),
  path: (point, params) => ({
    start: point, gone: escaped,
    step(z) {
      const raised = power(z, params.power);
      return add(raised, divide(constantOf(params), raised));
    },
  }),
};
