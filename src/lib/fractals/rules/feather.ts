import { INSIDE, between, repeatCheck } from "../tools/escape.ts";
import { orbit } from "../tools/glsl.ts";
import { ZERO, beyond } from "../tools/points.ts";
import type { FractalRule } from "../types.ts";

/** How far out a point counts as gone. Near, because the way further out is chaotic too and would only blur the plumes. */
const LIMIT = 10;
const LOG_LIMIT = Math.log(LIMIT * LIMIT);

/**
 * Feather: z -> z³ / (1 + Re(z)² + i Im(z)²) + c. Far out the division takes back two of the three powers, so a
 * point gets away by a factor at each step, not by a power. Its last step is therefore shared out by logarithms.
 */
export function feather(cx: number, cy: number, maxIterations: number): number {
  const repeats = repeatCheck();
  let zx = 0;
  let zy = 0;
  let last = 0;
  for (let n = 0; n < maxIterations; n++) {
    const x2 = zx * zx;
    const y2 = zy * zy;
    const px = zx * (x2 - 3 * y2);
    const py = zy * (3 * x2 - y2);
    const below = 1 + x2;
    const m = below * below + y2 * y2;
    zx = (px * below + py * y2) / m + cx;
    zy = (py * below - px * y2) / m + cy;
    const size = zx * zx + zy * zy;
    if (size > LIMIT * LIMIT) return n + between(Math.log(last), Math.log(size), LOG_LIMIT);
    last = size;
    if (repeats(n, zx, zy)) return INSIDE;
  }
  return INSIDE;
}

export const featherRule: FractalRule = {
  value: feather,
  gpu: orbit("vec2 z = vec2(0.0);", `
    vec2 last = z;
    vec2 s = z * z;
    z = times(z * vec2(s.x - 3.0 * s.y, 3.0 * s.x - s.y), inverse_(vec2(1.0 + s.x, s.y))) + p;
    if (dot(z, z) > ${LIMIT * LIMIT}.0) {
      float from = logSize(last);
      return float(n) + clamp((log(${LIMIT}.0) - from) / (logSize(z) - from), 0.0, 1.0);
    }`),
  path: ([cx, cy]) => ({
    start: ZERO, gone: beyond(LIMIT),
    // Sums in the same order as above. The way out is chaotic, so other rounding would soon lead elsewhere.
    step([x, y]) {
      const x2 = x * x;
      const y2 = y * y;
      const px = x * (x2 - 3 * y2);
      const py = y * (3 * x2 - y2);
      const below = 1 + x2;
      const m = below * below + y2 * y2;
      return [(px * below + py * y2) / m + cx, (py * below - px * y2) / m + cy];
    },
  }),
};
