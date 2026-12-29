import { INSIDE } from "../tools/escape.ts";
import { orbit } from "../tools/glsl.ts";
import { ONE, add, beyond } from "../tools/points.ts";
import type { FractalRule } from "../types.ts";
import { newtonStep } from "./newton.ts";

/** How short a step of Nova must be to count as settled. */
const NOVA_EPSILON = 1e-5;

/** Nova: Newton's method on z^degree - 1, pushed off course by c at every step. Starts from 1. */
export function nova(cx: number, cy: number, degree: number, maxIterations: number): number {
  let zx = 1;
  let zy = 0;
  let last = Infinity;
  let savedX = NaN;
  let savedY = NaN;
  let nextSave = 16;
  for (let n = 0; n < maxIterations; n++) {
    let px = 1;
    let py = 0;
    for (let k = 1; k < degree; k++) {
      const x = px * zx - py * zy;
      py = px * zy + py * zx;
      px = x;
    }
    const m = px * px + py * py;
    if (m === 0) return INSIDE;
    const x = ((degree - 1) * zx + px / m) / degree + cx;
    const y = ((degree - 1) * zy - py / m) / degree + cy;
    const move = Math.hypot(x - zx, y - zy);
    if (move < NOVA_EPSILON) {
      if (last === Infinity) return 0;
      // How far through this step the moves became small enough.
      const part = move > 0 ? Math.log(last / NOVA_EPSILON) / Math.log(last / move) : 0;
      return n - 1 + part;
    }
    zx = x;
    zy = y;
    last = move;
    if (zx === savedX && zy === savedY) return INSIDE;
    if (n === nextSave) {
      savedX = zx;
      savedY = zy;
      nextSave *= 2;
    }
  }
  return INSIDE;
}

export const novaRule: FractalRule = {
  value: (x, y, maxIterations, params) => nova(x, y, params.power, maxIterations),
  gpu: orbit("vec2 z = vec2(1.0, 0.0); float last = -1.0;", `
    vec2 q = uPower > 2 ? power(z, uPower - 1) : z;
    if (q == vec2(0.0)) return INSIDE;
    vec2 by = (inverse_(q) - z) / float(uPower) + p;
    float move = length(by);
    if (move < 1e-5) return last < 0.0 ? 0.0 : float(n - 1) + (move > 0.0 ? log(last / 1e-5) / log(last / move) : 0.0);
    z += by;
    last = move;`),
  path: (c, params) => ({ start: ONE, gone: beyond(1e12), step: (z) => add(newtonStep(z, params.power), c) }),
};
