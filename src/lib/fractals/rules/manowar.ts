import { BAILOUT_SQUARED, INSIDE, repeatCheck, smooth } from "../tools/escape.ts";
import { escaping } from "../tools/glsl.ts";
import { add, escaped, square } from "../tools/points.ts";
import type { FractalRule } from "../types.ts";

/** Manowar: z -> z² + (the value before z) + c. Both the start and the value before it are c. */
export function manowar(cx: number, cy: number, maxIterations: number): number {
  const repeats = repeatCheck();
  let zx = cx;
  let zy = cy;
  let previousX = cx;
  let previousY = cy;
  for (let n = 0; n < maxIterations; n++) {
    const x = zx * zx - zy * zy + previousX + cx;
    const y = 2 * zx * zy + previousY + cy;
    previousX = zx;
    previousY = zy;
    zx = x;
    zy = y;
    const m = zx * zx + zy * zy;
    if (m > BAILOUT_SQUARED) return smooth(n, m, 2);
    if (repeats(n, zx, zy) && zx === previousX && zy === previousY) return INSIDE;
  }
  return INSIDE;
}

export const manowarRule: FractalRule = {
  value: manowar,
  gpu: escaping("vec2 last = z; z = square(z) + before + p; before = last;", { start: "vec2 z = p; vec2 before = p;" }),
  path(c) {
    let before = c;
    return {
      start: c, gone: escaped,
      step(z) {
        const next = add(add(square(z), before), c);
        before = z;
        return next;
      },
    };
  },
};
