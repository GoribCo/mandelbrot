import { INSIDE } from "../tools/escape.ts";
import { add, beyond, constantOf } from "../tools/points.ts";
import { SETTLED, restless, restlessGpu } from "../tools/restless.ts";
import type { FractalRule } from "../types.ts";
import { newtonStep } from "./newton.ts";

const SCALE = 3;

/** The Julia sets of Nova: Newton's method on z^degree - 1 with the same push c at every step, starting from z. */
export function novaJulia(zx: number, zy: number, cx: number, cy: number, degree: number, maxIterations: number): number {
  let sum = 0;
  for (let n = 0; n < maxIterations; n++) {
    let px = 1;
    let py = 0;
    for (let k = 1; k < degree; k++) {
      const x = px * zx - py * zy;
      py = px * zy + py * zx;
      px = x;
    }
    const m = px * px + py * py;
    const x = ((degree - 1) * zx + px / m) / degree + cx;
    const y = ((degree - 1) * zy - py / m) / degree + cy;
    const move = Math.hypot(x - zx, y - zy);
    // From zero itself, or as good as that, it is thrown to infinity.
    if (!(move < 1e100)) return SCALE * (sum + 1);
    if (move < SETTLED) return SCALE * sum;
    sum += restless(move);
    zx = x;
    zy = y;
  }
  return INSIDE;
}

export const novaJuliaRule: FractalRule = {
  value: (x, y, maxIterations, { juliaRe, juliaIm, power }) => novaJulia(x, y, juliaRe, juliaIm, power, maxIterations),
  gpu: restlessGpu(`
    if (z == vec2(0.0)) return ${SCALE}.0 * (sum + 1.0);
    vec2 q = uPower > 2 ? power(z, uPower - 1) : z;
    next = z + (inverse_(q) - z) / float(uPower) + uConstant;`, SCALE),
  path: (point, params) => ({ start: point, gone: beyond(1e12), step: (z) => add(newtonStep(z, params.power), constantOf(params)) }),
};
