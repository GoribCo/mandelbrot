import { BAILOUT_SQUARED, INSIDE, smooth } from "../tools/escape.ts";
import { escaping } from "../tools/glsl.ts";
import { ZERO, add, escaped, scale, square } from "../tools/points.ts";
import type { FractalRule } from "../types.ts";

/** Spider: z -> z² + c, then c -> c/2 + z. Both start from the pixel's c. */
export function spider(cx: number, cy: number, maxIterations: number): number {
  let kx = cx;
  let ky = cy;
  let zx = 0;
  let zy = 0;
  for (let n = 0; n < maxIterations; n++) {
    const x = zx * zx - zy * zy + kx;
    zy = 2 * zx * zy + ky;
    zx = x;
    kx = kx / 2 + zx;
    ky = ky / 2 + zy;
    const m = zx * zx + zy * zy;
    if (m > BAILOUT_SQUARED) return smooth(n, m, 2);
  }
  return INSIDE;
}

export const spiderRule: FractalRule = {
  value: spider,
  gpu: escaping("z = square(z) + k; k = 0.5 * k + z;", { start: "vec2 z = vec2(0.0); vec2 k = p;" }),
  path(point) {
    let c = point;
    return {
      start: ZERO, gone: escaped,
      step(z) {
        const next = add(square(z), c);
        c = add(scale(c, 0.5), next);
        return next;
      },
    };
  },
};
