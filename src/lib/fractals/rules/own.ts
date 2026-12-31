/** A formula that somebody typed: in the explorer, or as the `rule:` of a fractal in contents/. */
import { programOf, runRule, type Op } from "../ownFormula.ts";
import { BAILOUT_SQUARED, INSIDE, LOG_BAILOUT, between, repeatCheck, smooth } from "../tools/escape.ts";
import { orbit } from "../tools/glsl.ts";
import { constantOf, escaped } from "../tools/points.ts";
import type { FractalParams, FractalRule } from "../types.ts";

/** How short a step must be to count as settled. */
const OWN_EPSILON = 1e-4;

/**
 * The value of a point under a formula that somebody typed. It starts from the point itself: z² + c takes 0
 * to c anyway, and formulas such as c/z have nothing to say about 0.
 */
export function ownValue(rule: string, x: number, y: number, cx: number, cy: number, maxIterations: number): number {
  const program = programOf(rule);
  const { re, im, result, degree } = program;
  // Where a far point does not run away by itself, as in Newton's method, what counts is how soon it settles.
  const settles = !(degree > 1);
  re[0] = x;
  im[0] = y;
  re[1] = cx;
  im[1] = cy;
  const repeats = repeatCheck();
  let before = Math.log(Math.max(1, x * x + y * y));
  let gapBefore = Infinity;
  for (let n = 0; n < maxIterations; n++) {
    const px = re[0];
    const py = im[0];
    runRule(program);
    const zx = (re[0] = re[result]);
    const zy = (im[0] = im[result]);
    const size = zx * zx + zy * zy;
    // Also for "not a number".
    if (!(size <= BAILOUT_SQUARED)) {
      if (degree > 1 && degree < Infinity && size < Infinity) return smooth(n, size, degree);
      return n + between(before, Math.log(size), 2 * LOG_BAILOUT);
    }
    before = Math.log(Math.max(1, size));
    if (settles) {
      const gap = Math.hypot(zx - px, zy - py);
      if (gap < OWN_EPSILON) return n + (gapBefore < Infinity ? between(-Math.log(gapBefore), -Math.log(gap), -Math.log(OWN_EPSILON)) : 0);
      gapBefore = gap;
    }
    if (repeats(n, zx, zy)) return INSIDE;
  }
  return INSIDE;
}

const GPU_HELP = `
vec2 power_(vec2 z, vec2 w) {
  if (z == vec2(0.0)) return w.x > 0.0 ? vec2(0.0) : w == vec2(0.0) ? vec2(1.0, 0.0) : vec2(1e38);
  vec2 l = vec2(logSize(z), atan(z.y, z.x));
  float turned = w.x * l.y + w.y * l.x;
  return exp(w.x * l.x - w.y * l.y) * vec2(cos(turned), sin(turned));
}
vec2 tan_(vec2 z) {
  if (abs(z.y) > 9.0) return vec2(0.0, sign(z.y));
  vec2 w = waves(2.0 * z.y);
  return vec2(sin(2.0 * z.x), w.y) / (cos(2.0 * z.x) + w.x);
}
vec2 root_(vec2 z) {
  float size = length(z);
  return vec2(sqrt(max(0.0, 0.5 * (size + z.x))), (z.y < 0.0 ? -1.0 : 1.0) * sqrt(max(0.0, 0.5 * (size - z.x))));
}
float between(float from, float to, float limit) { return clamp((limit - from) / (to - from), 0.0, 1.0); }
`;

const GPU_STEPS: Record<Op, (a: string, b: string) => string> = {
  add: (a, b) => `${a} + ${b}`,
  sub: (a, b) => `${a} - ${b}`,
  mul: (a, b) => (a === b ? `square(${a})` : `times(${a}, ${b})`),
  div: (a, b) => `times(${a}, inverse_(${b}))`,
  pow: (a, b) => `power_(${a}, ${b})`,
  neg: (a) => `-${a}`,
  sin: (a) => `vec2(sin(${a}.x), cos(${a}.x)) * waves(${a}.y)`,
  cos: (a) => `vec2(cos(${a}.x), -sin(${a}.x)) * waves(${a}.y)`,
  tan: (a) => `tan_(${a})`,
  exp: (a) => `exp(${a}.x) * vec2(cos(${a}.y), sin(${a}.y))`,
  log: (a) => `vec2(logSize(${a}), atan(${a}.y, ${a}.x))`,
  sqrt: (a) => `root_(${a})`,
  abs: (a) => `vec2(length(${a}), 0.0)`,
  conj: (a) => `vec2(${a}.x, -${a}.y)`,
  re: (a) => `vec2(${a}.x, 0.0)`,
  im: (a) => `vec2(${a}.y, 0.0)`,
};

/** The program for a formula that somebody typed. It is written from the steps that were read, never from the text. */
function gpuFor({ rule, fixed }: FractalParams): string {
  const { steps, constants, result, degree } = programOf(rule);
  const number = (value: number) => `float(${value.toExponential(9)})`;
  const slots = ["z", "c", ...constants.map(([x, y]) => `vec2(${number(x)}, ${number(y)})`)];
  const lines = steps.map(({ op, a, b }, i) => {
    slots.push(`s${i}`);
    return `vec2 s${i} = ${GPU_STEPS[op](slots[a], slots[b])};`;
  });
  const logLimit = LOG_BAILOUT;
  const far = degree > 1 && degree < Infinity
    ? `smoothly(n, z, ${number(degree)})`
    : `float(n) + between(before, logSize(z), ${number(logLimit)})`;
  const settled = `
    float gap = length(z - was);
    if (gap < 1e-4) return float(n) + (n > 0 ? between(-log(gapBefore), -log(max(gap, 1e-30)), -log(1e-4)) : 0.0);
    gapBefore = gap;`;
  return GPU_HELP + orbit(`vec2 z = p;
  vec2 c = ${fixed ? "uConstant" : "p"};
  float before = max(0.0, logSize(z));
  float gapBefore = 1.0;`, `
    vec2 was = z;
    ${lines.join("\n    ")}
    z = ${slots[result]};
    if (gone(z) || !(dot(z, z) <= BAILOUT)) return ${far};
    before = max(0.0, logSize(z));${degree > 1 ? "" : settled}`);
}

export const ownRule: FractalRule = {
  value: (x, y, maxIterations, { rule, fixed, juliaRe, juliaIm }) =>
    fixed ? ownValue(rule, x, y, juliaRe, juliaIm, maxIterations) : ownValue(rule, x, y, x, y, maxIterations),
  gpu: gpuFor,
  path: (point, params) => ({
    start: point, gone: escaped,
    step([x, y]) {
      const program = programOf(params.rule);
      const { re, im, result } = program;
      [re[0], im[0]] = [x, y];
      [re[1], im[1]] = params.fixed ? constantOf(params) : point;
      runRule(program);
      return [re[result], im[result]];
    },
  }),
};
