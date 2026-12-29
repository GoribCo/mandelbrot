import { INSIDE, WAVE_LIMIT, repeatCheck, smoothExponential } from "../tools/escape.ts";
import { orbit } from "../tools/glsl.ts";
import { constantOf, times } from "../tools/points.ts";
import type { FractalRule } from "../types.ts";

/** z -> c sin z, starting from z. Escapes up or down, where the sine grows without limit. */
export function sineJulia(zx: number, zy: number, cx: number, cy: number, maxIterations: number): number {
  const repeats = repeatCheck();
  for (let n = 0; n < maxIterations; n++) {
    const height = Math.abs(zy);
    if (height > WAVE_LIMIT) return smoothExponential(n, height, WAVE_LIMIT);
    const x = Math.sin(zx) * Math.cosh(zy);
    const y = Math.cos(zx) * Math.sinh(zy);
    zx = cx * x - cy * y;
    zy = cx * y + cy * x;
    if (repeats(n, zx, zy)) return INSIDE;
  }
  return INSIDE;
}

export const sineJuliaRule: FractalRule = {
  value: (x, y, maxIterations, { juliaRe, juliaIm }) => sineJulia(x, y, juliaRe, juliaIm, maxIterations),
  gpu: orbit("vec2 z = p;", `
    if (abs(z.y) > WAVE) return smoothExponential(n, log(abs(z.y)), WAVE);
    vec2 w = waves(z.y);
    z = times(uConstant, vec2(sin(z.x) * w.x, cos(z.x) * w.y));`),
  path: (point, params) => ({
    start: point, gone: ([, y]) => !(Math.abs(y) <= WAVE_LIMIT),
    step: ([x, y]) => times(constantOf(params), [Math.sin(x) * Math.cosh(y), Math.cos(x) * Math.sinh(y)]),
  }),
};
