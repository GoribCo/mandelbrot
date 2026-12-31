import { INSIDE, WAVE_LIMIT, repeatCheck, smoothExponential } from "../tools/escape.ts";
import { orbit } from "../tools/glsl.ts";
import { add, constantOf, square } from "../tools/points.ts";
import type { FractalRule } from "../types.ts";

/** z -> sin(z²) + c, starting from z. Escapes where the imaginary part of z² is large, as the sine is e to the power of that. */
export function sineSquare(zx: number, zy: number, cx: number, cy: number, maxIterations: number): number {
  const repeats = repeatCheck();
  for (let n = 0; n < maxIterations; n++) {
    const x = zx * zx - zy * zy;
    const y = 2 * zx * zy;
    const height = Math.abs(y);
    // The square doubles the exponent once more.
    if (height > WAVE_LIMIT) return smoothExponential(n, height, WAVE_LIMIT, 2);
    zx = Math.sin(x) * Math.cosh(y) + cx;
    zy = Math.cos(x) * Math.sinh(y) + cy;
    if (repeats(n, zx, zy)) return INSIDE;
  }
  return INSIDE;
}

export const sineSquareRule: FractalRule = {
  value: (x, y, maxIterations, { juliaRe, juliaIm }) => sineSquare(x, y, juliaRe, juliaIm, maxIterations),
  gpu: orbit("vec2 z = p;", `
    vec2 q = square(z);
    if (abs(q.y) > WAVE) return float(n + 1) - min(1.0, log(log(abs(q.y)) / log(WAVE)) / log(2.0 * WAVE / log(WAVE)));
    vec2 w = waves(q.y);
    z = vec2(sin(q.x) * w.x, cos(q.x) * w.y) + uConstant;`),
  path: (point, params) => ({
    start: point, gone: ([x, y]) => !(Math.abs(2 * x * y) <= WAVE_LIMIT),
    step(z) {
      const [x, y] = square(z);
      return add([Math.sin(x) * Math.cosh(y), Math.cos(x) * Math.sinh(y)], constantOf(params));
    },
  }),
};
