import { INSIDE, between } from "../tools/escape.ts";
import type { FractalRule } from "../types.ts";

/** Seconds in a step. */
const STEP = 0.035;
const GRAVITY = 9.8;
/** Steps for each whole number in the value. */
const PER_VALUE = 6;
const TURN = 2 * Math.PI;

/**
 * Two rods of 1 metre, one hanging from the other, each with its weight spread evenly. The point gives the angles from
 * which they are let go, x for the upper one and y for the lower. The value is how long it takes until either of them
 * goes over the top. Land is where neither does. The steps are those of Runge and Kutta, of fourth order.
 */
export function doublePendulum(x: number, y: number, maxIterations: number): number {
  let a = x - TURN * Math.round(x / TURN);
  let b = y - TURN * Math.round(y / TURN);
  // Too little energy to lift even the lower rod.
  if (3 * Math.cos(a) + Math.cos(b) > 2) return INSIDE;
  let p = 0;
  let q = 0;
  for (let n = 0; n < maxIterations; n++) {
    let [ka, kb, kp, kq] = [0, 0, 0, 0];
    let [sumA, sumB, sumP, sumQ] = [0, 0, 0, 0];
    for (let stage = 0; stage < 4; stage++) {
      const ahead = stage === 0 ? 0 : stage === 3 ? STEP : STEP / 2;
      const at = a + ahead * ka;
      const bt = b + ahead * kb;
      const pt = p + ahead * kp;
      const qt = q + ahead * kq;
      const cos = Math.cos(at - bt);
      const low = 16 - 9 * cos * cos;
      ka = (6 * (2 * pt - 3 * cos * qt)) / low;
      kb = (6 * (8 * qt - 3 * cos * pt)) / low;
      const pull = ka * kb * Math.sin(at - bt);
      kp = -0.5 * (pull + 3 * GRAVITY * Math.sin(at));
      kq = -0.5 * (GRAVITY * Math.sin(bt) - pull);
      const weight = stage === 0 || stage === 3 ? STEP / 6 : STEP / 3;
      sumA += weight * ka;
      sumB += weight * kb;
      sumP += weight * kp;
      sumQ += weight * kq;
    }
    const nextA = a + sumA;
    const nextB = b + sumB;
    if (Math.abs(nextA) > Math.PI || Math.abs(nextB) > Math.PI) {
      const part = Math.min(
        Math.abs(nextA) > Math.PI ? between(Math.abs(a), Math.abs(nextA), Math.PI) : 1,
        Math.abs(nextB) > Math.PI ? between(Math.abs(b), Math.abs(nextB), Math.PI) : 1,
      );
      return (n + part) / PER_VALUE;
    }
    a = nextA;
    b = nextB;
    p += sumP;
    q += sumQ;
  }
  return INSIDE;
}

export const doublePendulumRule: FractalRule = {
  value: doublePendulum,
  gpu: `
const float TOP = ${Math.PI};
vec4 push(vec4 s) {
  float c = cos(s.x - s.y);
  float low = 16.0 - 9.0 * c * c;
  float a = 6.0 * (2.0 * s.z - 3.0 * c * s.w) / low;
  float b = 6.0 * (8.0 * s.w - 3.0 * c * s.z) / low;
  float pull = a * b * sin(s.x - s.y);
  return vec4(a, b, -0.5 * (pull + ${3 * GRAVITY} * sin(s.x)), -0.5 * (${GRAVITY} * sin(s.y) - pull));
}
float passes(float from, float to) { return to > TOP ? clamp((TOP - from) / (to - from), 0.0, 1.0) : 1.0; }
float value(vec2 p) {
  vec2 start = p - 2.0 * TOP * round(p / (2.0 * TOP));
  if (3.0 * cos(start.x) + cos(start.y) > 2.0) return INSIDE;
  vec4 s = vec4(start, 0.0, 0.0);
  for (int n = 0; n < uLimit; n++) {
    vec4 k1 = push(s);
    vec4 k2 = push(s + ${STEP / 2} * k1);
    vec4 k3 = push(s + ${STEP / 2} * k2);
    vec4 k4 = push(s + ${STEP} * k3);
    vec4 next = s + ${STEP} / 6.0 * (k1 + 2.0 * (k2 + k3) + k4);
    vec2 now = abs(next.xy);
    if (max(now.x, now.y) > TOP) return (float(n) + min(passes(abs(s.x), now.x), passes(abs(s.y), now.y))) / ${PER_VALUE}.0;
    s = next;
  }
  return INSIDE;
}`,
};
