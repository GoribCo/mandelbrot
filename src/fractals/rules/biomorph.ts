import { INSIDE } from "../tools/escape.ts";
import { orbit } from "../tools/glsl.ts";
import { add, beyond, constantOf, power } from "../tools/points.ts";
import type { FractalRule } from "../types.ts";

const BIOMORPH_LIMIT = 10;

/**
 * Biomorph: z -> z^power + c until z is far away. Points that leave close to an axis,
 * with either part still small, are the creature and count as inside.
 */
export function biomorph(zx: number, zy: number, cx: number, cy: number, power: number, maxIterations: number): number {
  for (let n = 0; n < maxIterations; n++) {
    const m = zx * zx + zy * zy;
    if (m > BIOMORPH_LIMIT ** 2) {
      if (Math.abs(zx) < BIOMORPH_LIMIT || Math.abs(zy) < BIOMORPH_LIMIT) return INSIDE;
      return Math.max(0, n + 1 - Math.log(Math.log(m) / 2 / Math.log(BIOMORPH_LIMIT)) / Math.log(power));
    }
    let px = zx;
    let py = zy;
    for (let k = 1; k < power; k++) {
      const x = px * zx - py * zy;
      py = px * zy + py * zx;
      px = x;
    }
    zx = px + cx;
    zy = py + cy;
  }
  return INSIDE;
}

export const biomorphRule: FractalRule = {
  value: (x, y, maxIterations, { juliaRe, juliaIm, power: n }) => biomorph(x, y, juliaRe, juliaIm, n, maxIterations),
  gpu: orbit("vec2 z = p;", `
    if (dot(z, z) > 100.0) {
      if (abs(z.x) < 10.0 || abs(z.y) < 10.0) return INSIDE;
      return max(0.0, float(n + 1) - log(logSize(z) / log(10.0)) / log(float(uPower)));
    }
    z = power(z, uPower) + uConstant;`),
  path: (point, params) => ({ start: point, gone: beyond(BIOMORPH_LIMIT), step: (z) => add(power(z, params.power), constantOf(params)) }),
};
