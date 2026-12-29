import { INSIDE, WAVE_LIMIT, repeatCheck, smoothExponential } from "../tools/escape.ts";
import { orbit } from "../tools/glsl.ts";
import { add, scale, times, type Point } from "../tools/points.ts";
import type { FractalRule } from "../types.ts";

/** The Collatz rule carried over to every complex number: z -> (2 + 7z - (2 + 5z) cos(pi z)) / 4. */
export function collatz(zx: number, zy: number, maxIterations: number): number {
  const repeats = repeatCheck();
  for (let n = 0; n < maxIterations; n++) {
    const height = Math.PI * Math.abs(zy);
    if (height > WAVE_LIMIT) return smoothExponential(n, height, WAVE_LIMIT);
    if (Math.abs(zx) > 1e12) return n;
    const cosX = Math.cos(Math.PI * zx) * Math.cosh(Math.PI * zy);
    const cosY = -Math.sin(Math.PI * zx) * Math.sinh(Math.PI * zy);
    const kx = 2 + 5 * zx;
    const ky = 5 * zy;
    const x = (2 + 7 * zx - (kx * cosX - ky * cosY)) / 4;
    zy = (7 * zy - (kx * cosY + ky * cosX)) / 4;
    zx = x;
    if (repeats(n, zx, zy)) return INSIDE;
  }
  return INSIDE;
}

export const collatzRule: FractalRule = {
  value: collatz,
  gpu: orbit("const float PI = 3.14159265358979; vec2 z = p;", `
    float height = PI * abs(z.y);
    if (height > WAVE) return smoothExponential(n, log(height), WAVE);
    if (abs(z.x) > 1e12) return float(n);
    vec2 w = waves(PI * z.y);
    // Only the distance to the nearest even number matters to the cosine.
    float turn = PI * (z.x - 2.0 * round(0.5 * z.x));
    vec2 wave = vec2(cos(turn) * w.x, -sin(turn) * w.y);
    z = 0.25 * (vec2(2.0, 0.0) + 7.0 * z - times(vec2(2.0, 0.0) + 5.0 * z, wave));`),
  path: (point) => ({
    start: point, gone: ([x, y]) => !(Math.PI * Math.abs(y) <= WAVE_LIMIT && Math.abs(x) <= 1e12),
    step([x, y]) {
      const cosine: Point = [Math.cos(Math.PI * x) * Math.cosh(Math.PI * y), -Math.sin(Math.PI * x) * Math.sinh(Math.PI * y)];
      return scale(add([2 + 7 * x, 7 * y], scale(times([2 + 5 * x, 5 * y], cosine), -1)), 1 / 4);
    },
  }),
};
