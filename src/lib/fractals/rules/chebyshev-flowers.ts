import { INSIDE } from "../tools/escape.ts";
import { ONE, add, beyond, divide, power, scale, times } from "../tools/points.ts";
import { SETTLED, restless, restlessGpu } from "../tools/restless.ts";
import type { FractalRule } from "../types.ts";

const SCALE = 4;

/**
 * Chebyshev's method on z³ - 1, which also uses how the slope changes: z - f/f' - f² f'' / 2f'³. With w = 1/z³
 * that is z (5 + 5w - w²) / 9.
 */
export function chebyshevFlowers(zx: number, zy: number, maxIterations: number): number {
  let sum = 0;
  for (let n = 0; n < maxIterations; n++) {
    const px = zx * (zx * zx - 3 * zy * zy);
    const py = zy * (3 * zx * zx - zy * zy);
    const m = px * px + py * py;
    const wx = px / m;
    const wy = -py / m;
    const ux = (5 + 5 * wx - wx * wx + wy * wy) / 9;
    const uy = (5 * wy - 2 * wx * wy) / 9;
    const x = zx * ux - zy * uy;
    const y = zx * uy + zy * ux;
    const move = Math.hypot(x - zx, y - zy);
    // From zero itself, or as good as that, it is thrown to infinity.
    if (!(move < 1e100)) return SCALE * (sum + 1);
    if (move < SETTLED) return SCALE * sum;
    sum += restless(move);
    zx = x;
    zy = y;
  }
  return INSIDE;
}

export const chebyshevFlowersRule: FractalRule = {
  value: chebyshevFlowers,
  gpu: restlessGpu(`
    if (z == vec2(0.0)) return ${SCALE}.0 * (sum + 1.0);
    vec2 w = inverse_(power(z, 3));
    next = times(z, vec2(5.0, 0.0) + 5.0 * w - square(w)) / 9.0;`, SCALE),
  path: (point) => ({
    start: point, gone: beyond(1e12),
    step(z) {
      const w = divide(ONE, power(z, 3));
      return scale(times(z, add(add([5, 0], scale(w, 5)), scale(times(w, w), -1))), 1 / 9);
    },
  }),
};
