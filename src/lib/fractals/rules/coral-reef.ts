import { INSIDE, repeatCheck } from "../tools/escape.ts";
import { orbit } from "../tools/glsl.ts";
import { ZERO, beyond, constantOf, scale, times } from "../tools/points.ts";
import type { FractalRule } from "../types.ts";

/** How far from zero a point counts as gone, on either side. */
const LIMIT = 1000;
const LOG_LIMIT = Math.log(LIMIT);
/**
 * Nearer to zero than this a point counts as land. Each step there only multiplies it by c, so it needs a great many to
 * get away again, if it ever does. Without this, the land would depend on the step limit.
 */
const CAUGHT = 1e-14;
const LOG_CAUGHT = Math.log(CAUGHT);

/** z -> c z e^z, starting from z. */
export function coralReef(zx: number, zy: number, cx: number, cy: number, maxIterations: number): number {
  const repeats = repeatCheck();
  const turn = Math.log(cx * cx + cy * cy) / 2;
  for (let n = 0; n < maxIterations; n++) {
    // The next size is known before the step, however large it is.
    const now = Math.log(zx * zx + zy * zy) / 2;
    if (now < LOG_CAUGHT) return INSIDE;
    const next = now + turn + zx;
    if (next > LOG_LIMIT) return n + Math.max(0, (LOG_LIMIT - now) / (next - now));
    const size = Math.exp(zx);
    const ex = size * Math.cos(zy);
    const ey = size * Math.sin(zy);
    const x = zx * ex - zy * ey;
    const y = zx * ey + zy * ex;
    zx = cx * x - cy * y;
    zy = cx * y + cy * x;
    if (repeats(n, zx, zy)) return INSIDE;
  }
  return INSIDE;
}

export const coralReefRule: FractalRule = {
  value: (x, y, maxIterations, { juliaRe, juliaIm }) => coralReef(x, y, juliaRe, juliaIm, maxIterations),
  gpu: orbit("vec2 z = p; float turn = log(length(uConstant));", `
    if (max(abs(z.x), abs(z.y)) < 1e-30) return INSIDE;
    float now = logSize(z);
    if (now < ${LOG_CAUGHT}) return INSIDE;
    float next_ = now + turn + z.x;
    if (next_ > ${LOG_LIMIT}) return float(n) + max(0.0, (${LOG_LIMIT} - now) / (next_ - now));
    z = times(uConstant, times(z, exp(z.x) * vec2(cos(z.y), sin(z.y))));`),
  path: (point, params) => ({
    start: point, gone: beyond(LIMIT),
    step: (z) => Math.hypot(...z) < CAUGHT ? ZERO : times(constantOf(params), times(z, scale([Math.cos(z[1]), Math.sin(z[1])], Math.exp(z[0])))),
  }),
};
