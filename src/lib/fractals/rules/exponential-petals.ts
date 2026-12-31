import { INSIDE, repeatCheck } from "../tools/escape.ts";
import { orbit } from "../tools/glsl.ts";
import { ONE, constantOf, divide, scale, square, times } from "../tools/points.ts";
import type { FractalRule } from "../types.ts";

/** A point is thrown away once the real part of 1/z² passes this. */
const THROW = 9;

/**
 * z -> c e^(1/z²), starting from z. Near zero the exponent has no limit: on two sides it throws points out as far as
 * you like, and on the other two it draws them to zero. Points thrown out count as water, the petals.
 */
export function exponentialPetals(zx: number, zy: number, cx: number, cy: number, maxIterations: number): number {
  const repeats = repeatCheck();
  for (let n = 0; n < maxIterations; n++) {
    const x = zx * zx - zy * zy;
    const y = 2 * zx * zy;
    const m = x * x + y * y;
    if (m === 0) return n;
    const up = x / m;
    if (up > THROW) return n + 1 - Math.min(1, Math.log(up / THROW) / 3);
    const size = Math.exp(up);
    const wx = size * Math.cos(-y / m);
    const wy = size * Math.sin(-y / m);
    zx = cx * wx - cy * wy;
    zy = cx * wy + cy * wx;
    if (repeats(n, zx, zy)) return INSIDE;
  }
  return INSIDE;
}

const inverseSquare = (z: readonly [number, number]) => divide(ONE, square(z));

export const exponentialPetalsRule: FractalRule = {
  value: (x, y, maxIterations, { juliaRe, juliaIm }) => exponentialPetals(x, y, juliaRe, juliaIm, maxIterations),
  gpu: orbit("vec2 z = p;", `
    if (z == vec2(0.0)) return float(n);
    vec2 q = square(inverse_(z));
    if (q.x > ${THROW}.0) return float(n + 1) - min(1.0, log(q.x / ${THROW}.0) / 3.0);
    z = times(uConstant, exp(q.x) * vec2(cos(q.y), sin(q.y)));`),
  path: (point, params) => ({
    start: point, gone: (z) => !(inverseSquare(z)[0] <= THROW),
    step(z) {
      const [x, y] = inverseSquare(z);
      return times(constantOf(params), scale([Math.cos(y), Math.sin(y)], Math.exp(x)));
    },
  }),
};
