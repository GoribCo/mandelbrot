import { BAILOUT_SQUARED, INSIDE, repeatCheck, smooth } from "../tools/escape.ts";
import { escaping } from "../tools/glsl.ts";
import { add, constantOf, escaped, scale } from "../tools/points.ts";
import type { FractalRule } from "../types.ts";

const GLYNN_POWER = 1.5;

/** z -> z^1.5 + c, starting from z, with the main value of the root. */
export function glynn(zx: number, zy: number, cx: number, cy: number, maxIterations: number): number {
  const repeats = repeatCheck();
  for (let n = 0; n < maxIterations; n++) {
    const size = Math.hypot(zx, zy) ** GLYNN_POWER;
    const angle = Math.atan2(zy, zx) * GLYNN_POWER;
    zx = size * Math.cos(angle) + cx;
    zy = size * Math.sin(angle) + cy;
    const m = zx * zx + zy * zy;
    if (m > BAILOUT_SQUARED) return smooth(n, m, GLYNN_POWER);
    if (repeats(n, zx, zy)) return INSIDE;
  }
  return INSIDE;
}

export const glynnRule: FractalRule = {
  value: (x, y, maxIterations, { juliaRe, juliaIm }) => glynn(x, y, juliaRe, juliaIm, maxIterations),
  gpu: escaping(`float size = pow(length(z), ${GLYNN_POWER}); float angle = z == vec2(0.0) ? 0.0 : atan(z.y, z.x) * ${GLYNN_POWER};
    z = size * vec2(cos(angle), sin(angle)) + uConstant;`, { start: "vec2 z = p;", grows: String(GLYNN_POWER) }),
  path: (point, params) => ({
    start: point, gone: escaped,
    step([x, y]) {
      const angle = Math.atan2(y, x) * GLYNN_POWER;
      return add(scale([Math.cos(angle), Math.sin(angle)], Math.hypot(x, y) ** GLYNN_POWER), constantOf(params));
    },
  }),
};
