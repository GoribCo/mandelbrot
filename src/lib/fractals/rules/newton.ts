import { INSIDE } from "../tools/escape.ts";
import { ONE, add, beyond, divide, power, scale, type Point } from "../tools/points.ts";
import type { FractalRule } from "../types.ts";

/** How close to a root Newton's method must get before it counts as settled. */
const NEWTON_EPSILON = 1e-4;
const LOG_NEWTON_EPSILON = Math.log(NEWTON_EPSILON);

export interface NewtonResult {
  /** Steps taken to settle, or INSIDE if it never did. */
  value: number;
  /** Which root it settled on, counted anticlockwise from 0. */
  root: number;
}

/** Newton's method on z^degree - 1. */
export function newton(
  zx: number,
  zy: number,
  degree: number,
  maxIterations: number,
): NewtonResult {
  const sector = (2 * Math.PI) / degree;
  for (let n = 0; n <= maxIterations; n++) {
    const root = ((Math.round(Math.atan2(zy, zx) / sector) % degree) + degree) % degree;
    const dx = zx - Math.cos(root * sector);
    const dy = zy - Math.sin(root * sector);
    const distance = Math.sqrt(dx * dx + dy * dy);
    if (distance < NEWTON_EPSILON) {
      // Each step squares the distance, which makes this value continuous.
      const ratio = Math.log(Math.max(distance, 1e-16)) / LOG_NEWTON_EPSILON;
      return { value: Math.max(0, n + 1 - Math.log2(ratio)), root };
    }
    // z - (z^d - 1) / (d z^(d-1))  =  ((d - 1) z + z^(1-d)) / d
    let px = 1;
    let py = 0;
    for (let k = 1; k < degree; k++) {
      const x = px * zx - py * zy;
      py = px * zy + py * zx;
      px = x;
    }
    const m = px * px + py * py;
    if (m === 0) return { value: INSIDE, root: 0 };
    zx = ((degree - 1) * zx + px / m) / degree;
    zy = ((degree - 1) * zy - py / m) / degree;
  }
  return { value: INSIDE, root: 0 };
}

/** One step of Newton's method on z^degree - 1. */
export const newtonStep = (z: Point, degree: number): Point =>
  scale(add(scale(z, degree - 1), divide(ONE, power(z, degree - 1))), 1 / degree);

export const newtonRule: FractalRule = {
  value: (x, y, maxIterations, params) => newton(x, y, params.power, maxIterations).value,
  valueAndRoot: (x, y, maxIterations, params) => newton(x, y, params.power, maxIterations),
  path: (point, params) => ({ start: point, gone: beyond(1e12), step: (z) => newtonStep(z, params.power) }),
};
