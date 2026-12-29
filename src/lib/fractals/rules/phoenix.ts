import { BAILOUT_SQUARED, INSIDE, smooth } from "../tools/escape.ts";
import { escaping } from "../tools/glsl.ts";
import { ZERO, add, escaped, scale, square } from "../tools/points.ts";
import type { FractalRule } from "../types.ts";

/**
 * z -> z² + c + p · (the value before z), for real c and p. The start is the pixel
 * with its two parts swapped, which stands the figure upright.
 */
export function phoenix(
  x: number,
  y: number,
  c: number,
  p: number,
  maxIterations: number,
): number {
  let zx = y;
  let zy = x;
  let previousX = 0;
  let previousY = 0;
  for (let n = 0; n < maxIterations; n++) {
    const nextX = zx * zx - zy * zy + c + p * previousX;
    const nextY = 2 * zx * zy + p * previousY;
    previousX = zx;
    previousY = zy;
    zx = nextX;
    zy = nextY;
    const m = zx * zx + zy * zy;
    if (m > BAILOUT_SQUARED) return smooth(n, m, 2);
  }
  return INSIDE;
}

export const phoenixRule: FractalRule = {
  value: (x, y, maxIterations, { phoenixC, phoenixP }) => phoenix(x, y, phoenixC, phoenixP, maxIterations),
  gpu: escaping("vec2 last = z; z = square(z) + vec2(uPhoenix.x, 0.0) + uPhoenix.y * before; before = last;",
    { start: "vec2 z = p.yx; vec2 before = vec2(0.0);" }),
  path([x, y], { phoenixC, phoenixP }) {
    let before = ZERO;
    return {
      start: [y, x], gone: escaped,
      step(z) {
        const next = add(add(square(z), [phoenixC, 0]), scale(before, phoenixP));
        before = z;
        return next;
      },
      show: ([right, up]) => [up, right],
    };
  },
};
