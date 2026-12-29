/** Follows one point of a fractal step by step. No React, no DOM. */
import { programOf, runRule } from "./ownFormula.ts";
import { EXPONENTIAL_LIMIT, GLYNN_POWER, type FractalKind, type FractalParams } from "./formulas.ts";

type Point = readonly [x: number, y: number];

interface Rule {
  start: Point;
  step(z: Point): Point;
  /** Gone for good, like in the chart. */
  gone(z: Point): boolean;
  /** Where a value belongs on the chart, if the chart is turned. */
  show?(z: Point): Point;
}

export interface PointPath {
  /** The start and the first steps, for drawing. */
  points: Point[];
  end:
    | { type: "leaves"; steps: number }
    /** With a single point, it settles there. */
    | { type: "loop"; points: Point[] }
    | { type: "stays" };
}

/** Shapes that no path of a point explains. */
const WITHOUT: readonly FractalKind[] = [
  "lyapunov", "apollonian-gasket", "sierpinski-triangle", "sierpinski-carpet", "hexaflake", "dragon-curve", "barnsley-fern", "koch-snowflake",
];
export const hasPath = (kind: FractalKind) => !WITHOUT.includes(kind);

const SHOWN = 200;
/** Even where the chart needs fewer, as a loop can take long to become clear. */
const MIN_STEPS = 2000;
const LONGEST_LOOP = 256;
const SAME = 1e-6;

const add = ([a, b]: Point, [c, d]: Point): Point => [a + c, b + d];
const times = ([a, b]: Point, [c, d]: Point): Point => [a * c - b * d, a * d + b * c];
const scale = ([a, b]: Point, by: number): Point => [a * by, b * by];
const divide = ([a, b]: Point, [c, d]: Point): Point => {
  const m = c * c + d * d;
  return [(a * c + b * d) / m, (b * c - a * d) / m];
};
const power = (z: Point, n: number): Point => {
  let result = z;
  for (let k = 1; k < n; k++) result = times(result, z);
  return result;
};
const square = (z: Point) => times(z, z);
const far = (limit: number) => ([x, y]: Point) => !(x * x + y * y <= limit * limit);

function ruleFor(kind: FractalKind, p: Point, params: FractalParams): Rule {
  const zero: Point = [0, 0];
  const one: Point = [1, 0];
  const constant: Point = [params.juliaRe, params.juliaIm];
  const n = params.power;
  const [px, py] = p;
  const gone = far(256);
  switch (kind) {
    case "own":
      return {
        start: p, gone,
        step([x, y]) {
          const program = programOf(params.rule);
          const { re, im, result } = program;
          [re[0], im[0]] = [x, y];
          [re[1], im[1]] = params.fixed ? constant : p;
          runRule(program);
          return [re[result], im[result]];
        },
      };
    case "julia":
      return { start: p, gone, step: (z) => add(square(z), constant) };
    case "burning-ship":
      return { start: zero, gone, step: ([x, y]) => [x * x - y * y + px, -2 * Math.abs(x * y) + py] };
    case "celtic":
      return { start: zero, gone, step: ([x, y]) => [Math.abs(x * x - y * y) + px, 2 * x * y + py] };
    case "buffalo":
      return { start: zero, gone, step: ([x, y]) => [Math.abs(x * x - y * y) + px, -2 * Math.abs(x * y) + py] };
    case "tricorn":
      return { start: zero, gone, step: ([x, y]) => [x * x - y * y + px, -2 * x * y + py] };
    case "perpendicular-ship":
      return { start: zero, gone, step: ([x, y]) => [x * x - y * y + px, 2 * x * Math.abs(y) + py] };
    case "multibrot":
      return { start: zero, gone, step: (z) => add(power(z, n), p) };
    case "phoenix": {
      let before = zero;
      return {
        start: [py, px], gone,
        step(z) {
          const next = add(add(square(z), [params.phoenixC, 0]), scale(before, params.phoenixP));
          before = z;
          return next;
        },
        show: ([x, y]) => [y, x],
      };
    }
    case "spider": {
      let c = p;
      return {
        start: zero, gone,
        step(z) {
          const next = add(square(z), c);
          c = add(scale(c, 0.5), next);
          return next;
        },
      };
    }
    case "lambda":
      return { start: [0.5, 0], gone, step: (z) => times(p, add(z, scale(square(z), -1))) };
    case "newton":
    case "nova": {
      const nova = kind === "nova";
      return {
        start: nova ? one : p, gone: far(1e12),
        step(z) {
          const next = scale(add(scale(z, n - 1), divide(one, power(z, n - 1))), 1 / n);
          return nova ? add(next, p) : next;
        },
      };
    }
    case "magnet":
      return { start: zero, gone, step: (z) => square(divide(add(square(z), [px - 1, py]), add(scale(z, 2), [px - 2, py]))) };
    case "magnet-2": {
      const c1: Point = [px - 1, py];
      const c2: Point = [px - 2, py];
      const both = times(c1, c2);
      return {
        start: zero, gone,
        step: (z) => square(divide(
          add(add(power(z, 3), scale(times(c1, z), 3)), both),
          add(add(add(scale(square(z), 3), scale(times(c2, z), 3)), both), one),
        )),
      };
    }
    case "sine-julia":
      return {
        start: p, gone: ([, y]) => !(Math.abs(y) <= 40),
        step: ([x, y]) => times(constant, [Math.sin(x) * Math.cosh(y), Math.cos(x) * Math.sinh(y)]),
      };
    case "cosine-mandelbrot":
      return {
        start: zero, gone: ([, y]) => !(Math.abs(y) <= 40),
        step: ([x, y]) => times(p, [Math.cos(x) * Math.cosh(y), -Math.sin(x) * Math.sinh(y)]),
      };
    case "exponential-julia":
      return {
        start: p, gone: ([x]) => !(x <= EXPONENTIAL_LIMIT),
        step: ([x, y]) => times(constant, scale([Math.cos(y), Math.sin(y)], Math.exp(x))),
      };
    case "glynn":
      return {
        start: p, gone,
        step([x, y]) {
          const angle = Math.atan2(y, x) * GLYNN_POWER;
          return add(scale([Math.cos(angle), Math.sin(angle)], Math.hypot(x, y) ** GLYNN_POWER), constant);
        },
      };
    case "teardrop": {
      const c = px === 0 && py === 0 ? ([Infinity, 0] as const) : divide(one, p);
      return { start: zero, gone, step: (z) => add(square(z), c) };
    }
    case "collatz":
      return {
        start: p, gone: ([x, y]) => !(Math.PI * Math.abs(y) <= 40 && Math.abs(x) <= 1e12),
        step([x, y]) {
          const cosine: Point = [Math.cos(Math.PI * x) * Math.cosh(Math.PI * y), -Math.sin(Math.PI * x) * Math.sinh(Math.PI * y)];
          return scale(add([2 + 7 * x, 7 * y], scale(times([2 + 5 * x, 5 * y], cosine), -1)), 1 / 4);
        },
      };
    case "power-tower": {
      const log: Point = [Math.log(Math.hypot(px, py)), Math.atan2(py, px)];
      return {
        start: one, gone: far(1e150),
        step(z) {
          const [x, y] = times(z, log);
          return scale([Math.cos(y), Math.sin(y)], Math.exp(x));
        },
      };
    }
    case "biomorph":
      return { start: p, gone: far(10), step: (z) => add(power(z, n), constant) };
    case "mcmullen":
      return {
        start: p, gone,
        step(z) {
          const raised = power(z, n);
          return add(raised, divide(constant, raised));
        },
      };
    default:
      return { start: zero, gone, step: (z) => add(square(z), p) };
  }
}

/** Where the formula takes the point (x, y) of a chart, and how that ends. */
export function followPoint(kind: FractalKind, x: number, y: number, params: FractalParams, steps: number): PointPath {
  const { start, step, gone, show = (z: Point) => z } = ruleFor(kind, [x, y], params);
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
