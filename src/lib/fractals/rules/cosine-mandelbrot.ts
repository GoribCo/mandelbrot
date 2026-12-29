import { INSIDE, WAVE_LIMIT, repeatCheck, smoothExponential } from "../tools/escape.ts";
import { orbit } from "../tools/glsl.ts";
import { ZERO, times } from "../tools/points.ts";
import type { FractalRule } from "../types.ts";

/**
 * Whether c cos z has a value that stays put and draws in its surroundings. Then the orbit of 0 ends there, as
 * every turning point of c cos z has the same orbit from its second step on. Newton's method finds the value, if it is near 0.
 */
function cosineSettles(cx: number, cy: number): boolean {
  let zx = cx;
  let zy = cy;
  for (let n = 0; n < 12; n++) {
    const up = Math.exp(zy) / 2;
    const down = 0.25 / up;
    const cosX = Math.cos(zx) * (up + down);
    const cosY = -Math.sin(zx) * (up - down);
    const sinX = Math.sin(zx) * (up + down);
    const sinY = Math.cos(zx) * (up - down);
    // The slope of c cos z there is -s. It draws in if that is less than 1 in size.
    const sx = cx * sinX - cy * sinY;
    const sy = cx * sinY + cy * sinX;
    const offX = zx - (cx * cosX - cy * cosY);
    const offY = zy - (cx * cosY + cy * cosX);
    if (offX * offX + offY * offY < 1e-24) return sx * sx + sy * sy < 0.9999;
    const m = (1 + sx) * (1 + sx) + sy * sy;
    zx -= (offX * (1 + sx) + offY * sy) / m;
    zy -= (offY * (1 + sx) - offX * sy) / m;
    if (!(Math.abs(zy) < WAVE_LIMIT)) return false;
  }
  return false;
}

/** z -> c cos z from 0, where the cosine turns back. Escapes up or down, like the sine. */
export function cosineMandelbrot(cx: number, cy: number, maxIterations: number): number {
  if (cosineSettles(cx, cy)) return INSIDE;
  let zx = 0;
  let zy = 0;
  const repeats = repeatCheck();
  for (let n = 0; n < maxIterations; n++) {
    const height = Math.abs(zy);
    if (height > WAVE_LIMIT) return smoothExponential(n, height, WAVE_LIMIT);
    // One exponential instead of cosh and sinh, which take most of the time here.
    const up = Math.exp(zy) / 2;
    const down = 0.25 / up;
    const x = Math.cos(zx) * (up + down);
    const y = -Math.sin(zx) * (up - down);
    zx = cx * x - cy * y;
    zy = cx * y + cy * x;
    if (repeats(n, zx, zy)) return INSIDE;
  }
  return INSIDE;
}

export const cosineMandelbrotRule: FractalRule = {
  value: cosineMandelbrot,
  gpu: orbit("vec2 z = vec2(0.0);", `
    if (abs(z.y) > WAVE) return smoothExponential(n, log(abs(z.y)), WAVE);
    vec2 w = waves(z.y);
    z = times(p, vec2(cos(z.x) * w.x, -sin(z.x) * w.y));`),
  path: (c) => ({
    start: ZERO, gone: ([, y]) => !(Math.abs(y) <= WAVE_LIMIT),
    step: ([x, y]) => times(c, [Math.cos(x) * Math.cosh(y), -Math.sin(x) * Math.sinh(y)]),
  }),
};
