/** Follows one point of a fractal step by step. No React, no DOM. */
import { ruleOf, type FractalKind, type FractalParams } from "./index.ts";
import type { Point } from "./tools/points.ts";

export interface PointPath {
  /** The start and the first steps, for drawing. */
  points: Point[];
  end:
    | { type: "leaves"; steps: number }
    /** With a single point, it settles there. */
    | { type: "loop"; points: Point[] }
    | { type: "stays" };
}

/** Shapes built in levels have no path. */
export const hasPath = (kind: FractalKind) => ruleOf(kind).path !== undefined;

const SHOWN = 200;
/** Even where the chart needs fewer, as a loop can take long to become clear. */
const MIN_STEPS = 2000;
const LONGEST_LOOP = 256;
const SAME = 1e-6;

/** Where the formula takes the point (x, y) of a chart, and how that ends. */
export function followPoint(kind: FractalKind, x: number, y: number, params: FractalParams, steps: number): PointPath {
  const rule = ruleOf(kind).path?.([x, y], params);
  if (!rule) throw new Error(`${kind} has no path of a point.`);
  const { start, step, gone, show = (z: Point) => z } = rule;
  const points = [show(start)];
  let z = start;
  if (gone(z)) return { points, end: { type: "leaves", steps: 0 } };
  for (let n = 1; n <= Math.max(MIN_STEPS, steps); n++) {
    z = step(z);
    const lost = gone(z);
    if (points.length <= SHOWN && Number.isFinite(z[0]) && Number.isFinite(z[1])) points.push(show(z));
    if (lost) return { points, end: { type: "leaves", steps: n } };
  }
  const loop = [show(z)];
  const last = z;
  const same = SAME * Math.max(1, Math.hypot(...last));
  for (let n = 1; n <= LONGEST_LOOP; n++) {
    z = step(z);
    if (Math.hypot(z[0] - last[0], z[1] - last[1]) < same) return { points, end: { type: "loop", points: loop } };
    loop.push(show(z));
  }
  return { points, end: { type: "stays" } };
}
