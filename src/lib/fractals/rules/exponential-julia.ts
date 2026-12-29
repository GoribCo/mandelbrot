import { INSIDE, repeatCheck, smoothExponential } from "../tools/escape.ts";
import { orbit } from "../tools/glsl.ts";
import { constantOf, scale, times } from "../tools/points.ts";
import type { FractalRule } from "../types.ts";

/** A point is gone once the real part of z passes this. */
const EXPONENTIAL_LIMIT = 50;

/** z -> c e^z, starting from z. Escapes to the right, where the exponential grows without limit. */
export function exponentialJulia(zx: number, zy: number, cx: number, cy: number, maxIterations: number): number {
  const repeats = repeatCheck();
  for (let n = 0; n < maxIterations; n++) {
    if (zx > EXPONENTIAL_LIMIT) return smoothExponential(n, zx, EXPONENTIAL_LIMIT);
    const size = Math.exp(zx);
    const x = size * Math.cos(zy);
    const y = size * Math.sin(zy);
    zx = cx * x - cy * y;
    zy = cx * y + cy * x;
    if (repeats(n, zx, zy)) return INSIDE;
  }
  return INSIDE;
}

export const exponentialJuliaRule: FractalRule = {
  value: (x, y, maxIterations, { juliaRe, juliaIm }) => exponentialJulia(x, y, juliaRe, juliaIm, maxIterations),
  gpu: orbit("vec2 z = p;", `
    if (z.x > ${EXPONENTIAL_LIMIT}.0) return smoothExponential(n, log(z.x), ${EXPONENTIAL_LIMIT}.0);
    z = times(uConstant, exp(z.x) * vec2(cos(z.y), sin(z.y)));`),
  path: (point, params) => ({
    start: point, gone: ([x]) => !(x <= EXPONENTIAL_LIMIT),
    step: ([x, y]) => times(constantOf(params), scale([Math.cos(y), Math.sin(y)], Math.exp(x))),
  }),
};
