import { INSIDE, repeatCheck, smoothExponential } from "../tools/escape.ts";
import { orbit } from "../tools/glsl.ts";
import { ONE, beyond, scale, times, type Point } from "../tools/points.ts";
import type { FractalRule } from "../types.ts";

/** A point has escaped once the exponent passes this. */
const TOWER_LIMIT = 600;

/** Power tower: c, c^c, c^(c^c) and so on, using the main value of the logarithm. */
export function powerTower(cx: number, cy: number, maxIterations: number): number {
  const logX = Math.log(Math.hypot(cx, cy));
  const logY = Math.atan2(cy, cx);
  if (logX === -Infinity) return INSIDE;
  let zx = 1;
  let zy = 0;
  const repeats = repeatCheck();
  for (let n = 0; n < maxIterations; n++) {
    const wx = zx * logX - zy * logY;
    const wy = zx * logY + zy * logX;
    if (wx > TOWER_LIMIT) return smoothExponential(n, wx, TOWER_LIMIT);
    const size = Math.exp(wx);
    zx = size * Math.cos(wy);
    zy = size * Math.sin(wy);
    if (repeats(n, zx, zy)) return INSIDE;
  }
  return INSIDE;
}

export const powerTowerRule: FractalRule = {
  value: powerTower,
  gpu: orbit("if (p == vec2(0.0)) return INSIDE; vec2 l = vec2(log(length(p)), atan(p.y, p.x)); vec2 z = vec2(1.0, 0.0);", `
    vec2 w = times(z, l);
    if (w.x > 600.0) return smoothExponential(n, log(w.x), 600.0);
    if (w.x > 80.0) {
      // e^w is too large for a number here, but it is clear what comes next: far to the right, or 0.
      float on = cos(w.y) * l.x - sin(w.y) * l.y;
      if (++n >= uLimit) return INSIDE;
      if (on > 0.0) return smoothExponential(n, max(log(600.0), w.x + log(on)), 600.0);
      z = vec2(0.0);
    } else z = exp(w.x) * vec2(cos(w.y), sin(w.y));`),
  path([cx, cy]) {
    const log: Point = [Math.log(Math.hypot(cx, cy)), Math.atan2(cy, cx)];
    return {
      start: ONE, gone: beyond(1e150),
      step(z) {
        const [x, y] = times(z, log);
        return scale([Math.cos(y), Math.sin(y)], Math.exp(x));
      },
    };
  },
};
