import { INSIDE } from "../tools/escape.ts";
import { beyond } from "../tools/points.ts";
import { SETTLED, restless } from "../tools/restless.ts";
import type { FractalRule } from "../types.ts";

const SCALE = 2;
const TURN = 2 * Math.PI;
/** Right of here a point walks back by exactly 1 a step, so there is no need to follow it. */
const WALK = 40;
/** Long walks count as at most this many steps, or the colours would race. */
const LONGEST_WALK = 60;
/** Left of here a step goes further than numbers in a graphics chip reach. */
const EDGE = -80;

const walked = (steps: number) => LONGEST_WALK * (1 - Math.exp(-steps / LONGEST_WALK));

/** Newton's method on e^z - 1, which is z - 1 + e^(-z). Its roots stand 2 pi apart, one above the other. */
export function newtonArches(zx: number, zy: number, maxIterations: number): number {
  let sum = 0;
  for (let n = 0; n < maxIterations; n++) {
    // The picture repeats, so any turn will do. Small numbers keep their digits.
    zy -= TURN * Math.round(zy / TURN);
    if (zx > WALK) {
      const steps = Math.floor(zx - WALK);
      const part = zx - WALK - steps;
      sum += (walked(steps) + part * (walked(steps + 1) - walked(steps) - 1)) / Math.E;
      zx = WALK + part;
    }
    if (zx < EDGE) return SCALE * (sum + 1);
    const size = Math.exp(-zx);
    const dx = size * Math.cos(zy) - 1;
    const dy = -size * Math.sin(zy);
    const move = Math.sqrt(dx * dx + dy * dy);
    if (move < SETTLED) return SCALE * sum;
    sum += restless(move);
    zx += dx;
    zy += dy;
  }
  return INSIDE;
}

export const newtonArchesRule: FractalRule = {
  value: newtonArches,
  gpu: `
float walked(float steps) { return ${LONGEST_WALK}.0 * (1.0 - exp(-steps / ${LONGEST_WALK}.0)); }
float value(vec2 p) {
  vec2 z = p;
  float sum = 0.0;
  for (int n = 0; n < uLimit; n++) {
    z.y -= ${TURN} * round(z.y / ${TURN});
    if (z.x > ${WALK}.0) {
      float steps = floor(z.x - ${WALK}.0);
      float part = z.x - ${WALK}.0 - steps;
      sum += (walked(steps) + part * (walked(steps + 1.0) - walked(steps) - 1.0)) / ${Math.E};
      z.x = ${WALK}.0 + part;
    }
    if (z.x < ${EDGE}.0) return ${SCALE}.0 * (sum + 1.0);
    vec2 by = exp(-z.x) * vec2(cos(z.y), -sin(z.y)) - vec2(1.0, 0.0);
    float far = max(abs(by.x), abs(by.y));
    float move = far > 0.0 ? far * length(by / far) : 0.0;
    if (move < ${SETTLED}) return ${SCALE}.0 * sum;
    sum += exp(-1.0 / move);
    z += by;
  }
  return INSIDE;
}`,
  path: (point) => ({
    start: point, gone: beyond(1e12),
    step: ([x, y]) => [x - 1 + Math.exp(-x) * Math.cos(y), y - Math.exp(-x) * Math.sin(y)],
  }),
};
