/**
 * The formulas once more, in the language of graphics chips (GLSL). Plain text only: no React, no DOM.
 * src/explorer/gpu.ts runs them. Chips have numbers of about 7 digits instead of 16, so some
 * formulas are written differently here, to lose fewer of them. `formulas.ts` stays the measure.
 *
 * Newton and the shapes built in levels are missing: they are quick without a chip, or need long lists.
 */
import { BAILOUT_SQUARED, EXPONENTIAL_LIMIT, GLYNN_POWER, type FractalKind, type FractalParams, type RenderRequest } from "./formulas.ts";
import { programOf, type Op } from "./ownFormula.ts";

/** Pixels must be at least this far apart for their size, or neighbours round to the same number. */
const FINEST = 1e-6;
/** Each letter of a Lyapunov sequence takes one bit. */
const MOST_LETTERS = 30;

const HEAD = `#version 300 es
precision highp float;
precision highp int;
uniform vec2 uCentre;
uniform vec2 uSize;
uniform float uPixel;
uniform float uRowStart;
uniform int uLimit;
uniform vec2 uConstant;
uniform vec2 uPhoenix;
uniform int uPower;
uniform int uSequence;
uniform int uLetters;
out vec4 bytes;

const float INSIDE = -1.0;
const float BAILOUT = ${BAILOUT_SQUARED}.0;
const float WAVE = 40.0;

vec2 times(vec2 a, vec2 b) { return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }
vec2 square(vec2 z) { return vec2((z.x + z.y) * (z.x - z.y), 2.0 * z.x * z.y); }
/** 1 / z. Shrinks z first, as its square may be too small or large for a number here. */
vec2 inverse_(vec2 z) {
  float s = max(abs(z.x), abs(z.y));
  vec2 u = z / s;
  return vec2(u.x, -u.y) / dot(u, u) / s;
}
vec2 power(vec2 z, int n) {
  vec2 p = z;
  for (int k = 1; k < n; k++) p = times(p, z);
  return p;
}
float logSize(vec2 z) {
  vec2 a = abs(z);
  float high = min(max(a.x, a.y), 1e38);
  float part = min(a.x, a.y) / high;
  return log(high) + 0.5 * log(1.0 + part * part);
}
float smoothly(int n, vec2 z, float grows) {
  return max(0.0, float(n + 1) - log(logSize(z) / (0.5 * log(BAILOUT))) / log(grows));
}
bool gone(vec2 z) { return dot(z, z) > BAILOUT || max(abs(z.x), abs(z.y)) > 256.0; }
/** Where each step makes the next exponent about e^exponent. Takes the logarithm of the exponent. */
float smoothExponential(int n, float logExponent, float limit) {
  float top = log(limit);
  return float(n + 1) - min(1.0, log(logExponent / top) / log(limit / top));
}
/** (cosh y, sinh y), also near 0, where the usual sum loses digits. */
vec2 waves(float y) {
  float up = 0.5 * exp(y);
  float down = 0.25 / up;
  float s = y * y;
  return vec2(up + down, abs(y) < 0.5 ? y * (1.0 + s / 6.0 * (1.0 + s / 20.0 * (1.0 + s / 42.0))) : up - down);
}
`;

const MAIN = `
void main() {
  vec2 at = vec2(gl_FragCoord.x - 0.5 * uSize.x, 0.5 * uSize.y - uRowStart - gl_FragCoord.y) * uPixel;
  uint bits = floatBitsToUint(value(uCentre + at));
  bytes = vec4(uvec4(bits, bits >> 8, bits >> 16, bits >> 24) & 255u) / 255.0;
}
`;

/**
 * A loop over the steps of an orbit. `step` works out the next z from z and n, and may return a value.
 * An orbit that lands exactly on an earlier value repeats for ever. With fewer digits that comes sooner.
 */
const orbit = (start: string, step: string, end = "") => `
float value(vec2 p) {
  ${start}
  vec2 saved = vec2(1e30);
  int next = 8;
  for (int n = 0; n < uLimit; n++) {
    ${step}
    if (z == saved) return INSIDE;
    if (n == next) { saved = z; next *= 2; }
  }
  return INSIDE;
}
${end}`;

/** An orbit that is gone once it is far from 0. */
const escaping = (step: string, { start = "vec2 z = vec2(0.0);", grows = "2.0" } = {}) =>
  orbit(start, `${step}\n    if (gone(z)) return smoothly(n, z, ${grows});`);

/** Type 1 and 2 of Magnet. They follow u = z - 1, as they must tell how near z is to 1. */
const magnet = (toLow: string, top: string, grows: string) => orbit("vec2 z = vec2(-1.0, 0.0);", `
    vec2 low = ${toLow};
    if (low == vec2(0.0)) return float(n);
    vec2 w = times(${top}, inverse_(low));
    z = times(w, w + vec2(2.0, 0.0));
    if (gone(z + vec2(1.0, 0.0))) return smoothly(n, z + vec2(1.0, 0.0), 2.0);
    float gap = length(z);
    if (gap < 1e-4) return max(0.0, float(n + 1) - log(log(max(gap, 1e-16)) / log(1e-4)) / log(${grows}));`);

const MANDELBROT = `
float mandelbrot(vec2 c) {
  float y2 = c.y * c.y;
  float a = c.x - 0.25;
  float q = a * a + y2;
  if (q * (q + a) <= 0.25 * y2) return INSIDE;
  if ((c.x + 1.0) * (c.x + 1.0) + y2 <= 0.0625) return INSIDE;
  vec2 z = vec2(0.0);
  vec2 saved = z;
  int next = 8;
  for (int n = 0; n < uLimit; n++) {
    z = square(z) + c;
    if (gone(z)) return smoothly(n, z, 2.0);
    if (z == saved) return INSIDE;
    if (n == next) { saved = z; next *= 2; }
  }
  return INSIDE;
}
`;

const FORMULAS: Partial<Record<FractalKind, string>> = {
  mandelbrot: `${MANDELBROT} float value(vec2 p) { return mandelbrot(p); }`,
  teardrop: `${MANDELBROT} float value(vec2 p) { return p == vec2(0.0) ? 0.0 : mandelbrot(inverse_(p)); }`,
  julia: escaping("z = square(z) + uConstant;", { start: "vec2 z = p;" }),
  "burning-ship": escaping("z = square(z); z = vec2(z.x, -abs(z.y)) + p;"),
  celtic: escaping("z = square(z); z = vec2(abs(z.x), z.y) + p;"),
  buffalo: escaping("z = square(z); z = vec2(abs(z.x), -abs(z.y)) + p;"),
  tricorn: escaping("z = square(z); z = vec2(z.x, -z.y) + p;"),
  "perpendicular-ship": escaping("z = vec2((z.x + z.y) * (z.x - z.y), 2.0 * z.x * abs(z.y)) + p;"),
  multibrot: escaping("z = power(z, uPower) + p;", { grows: "float(uPower)" }),
  phoenix: escaping("vec2 last = z; z = square(z) + vec2(uPhoenix.x, 0.0) + uPhoenix.y * before; before = last;",
    { start: "vec2 z = p.yx; vec2 before = vec2(0.0);" }),
  spider: escaping("z = square(z) + k; k = 0.5 * k + z;", { start: "vec2 z = vec2(0.0); vec2 k = p;" }),
  lambda: escaping("z = times(p, z - square(z));", { start: "vec2 z = vec2(0.5, 0.0);" }),
  glynn: escaping(`float size = pow(length(z), ${GLYNN_POWER}); float angle = z == vec2(0.0) ? 0.0 : atan(z.y, z.x) * ${GLYNN_POWER};
    z = size * vec2(cos(angle), sin(angle)) + uConstant;`, { start: "vec2 z = p;", grows: String(GLYNN_POWER) }),
  mcmullen: escaping("vec2 q = power(z, uPower); if (q == vec2(0.0)) return float(n); z = q + times(uConstant, inverse_(q));",
    { start: "vec2 z = p;", grows: "float(uPower)" }),
  magnet: magnet("2.0 * z + p", "square(z)", "2.0"),
  "magnet-2": magnet("3.0 * times(z, z + p) + square(p)", "times(square(z), z)", "3.0"),
  nova: orbit("vec2 z = vec2(1.0, 0.0); float last = -1.0;", `
    vec2 q = uPower > 2 ? power(z, uPower - 1) : z;
    if (q == vec2(0.0)) return INSIDE;
    vec2 by = (inverse_(q) - z) / float(uPower) + p;
    float move = length(by);
    if (move < 1e-5) return last < 0.0 ? 0.0 : float(n - 1) + (move > 0.0 ? log(last / 1e-5) / log(last / move) : 0.0);
    z += by;
    last = move;`),
  lyapunov: `
float value(vec2 p) {
  int warmUp = (uLimit + 3) / 4;
  float x = 0.5;
  float sum = 0.0;
  float product = 1.0;
  int k = 0;
  for (int n = 0; n < warmUp + uLimit; n++) {
    float rate = ((uSequence >> k) & 1) == 1 ? p.y : p.x;
    k = k + 1 == uLetters ? 0 : k + 1;
    if (n >= warmUp) {
      product *= abs(rate * (1.0 - 2.0 * x));
      if (((n - warmUp) & 3) == 3) { sum += log(max(product, 1e-37)); product = 1.0; }
    }
    x = rate * x * (1.0 - x);
    if (!(abs(x) < 1e6)) return INSIDE;
  }
  float exponent = (sum + log(max(product, 1e-37))) / float(uLimit);
  float depth = 6.0 * (1.0 - exp(exponent * 1.2));
  return exponent < 0.0 ? depth * depth : INSIDE;
}`,
  "sine-julia": orbit("vec2 z = p;", `
    if (abs(z.y) > WAVE) return smoothExponential(n, log(abs(z.y)), WAVE);
    vec2 w = waves(z.y);
    z = times(uConstant, vec2(sin(z.x) * w.x, cos(z.x) * w.y));`),
  "cosine-mandelbrot": orbit("vec2 z = vec2(0.0);", `
    if (abs(z.y) > WAVE) return smoothExponential(n, log(abs(z.y)), WAVE);
    vec2 w = waves(z.y);
    z = times(p, vec2(cos(z.x) * w.x, -sin(z.x) * w.y));`),
  "exponential-julia": orbit("vec2 z = p;", `
    if (z.x > ${EXPONENTIAL_LIMIT}.0) return smoothExponential(n, log(z.x), ${EXPONENTIAL_LIMIT}.0);
    z = times(uConstant, exp(z.x) * vec2(cos(z.y), sin(z.y)));`),
  collatz: orbit("const float PI = 3.14159265358979; vec2 z = p;", `
    float height = PI * abs(z.y);
    if (height > WAVE) return smoothExponential(n, log(height), WAVE);
    if (abs(z.x) > 1e12) return float(n);
    vec2 w = waves(PI * z.y);
    // Only the distance to the nearest even number matters to the cosine.
    float turn = PI * (z.x - 2.0 * round(0.5 * z.x));
    vec2 wave = vec2(cos(turn) * w.x, -sin(turn) * w.y);
    z = 0.25 * (vec2(2.0, 0.0) + 7.0 * z - times(vec2(2.0, 0.0) + 5.0 * z, wave));`),
  "power-tower": orbit("if (p == vec2(0.0)) return INSIDE; vec2 l = vec2(log(length(p)), atan(p.y, p.x)); vec2 z = vec2(1.0, 0.0);", `
    vec2 w = times(z, l);
    if (w.x > 600.0) return smoothExponential(n, log(w.x), 600.0);
    if (w.x > 80.0) {
      // e^w is too large for a number here, but it is clear what comes next: far to the right, or 0.
      float on = cos(w.y) * l.x - sin(w.y) * l.y;
      if (++n >= uLimit) return INSIDE;
      if (on > 0.0) return smoothExponential(n, max(log(600.0), w.x + log(on)), 600.0);
      z = vec2(0.0);
    } else z = exp(w.x) * vec2(cos(w.y), sin(w.y));`),
  biomorph: orbit("vec2 z = p;", `
    if (dot(z, z) > 100.0) {
      if (abs(z.x) < 10.0 || abs(z.y) < 10.0) return INSIDE;
      return max(0.0, float(n + 1) - log(logSize(z) / log(10.0)) / log(float(uPower)));
    }
    z = power(z, uPower) + uConstant;`),
};

const OWN_HELP = `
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

const OWN_STEPS: Record<Op, (a: string, b: string) => string> = {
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
function ownProgram({ rule, fixed }: FractalParams): string {
  const { steps, constants, result, degree } = programOf(rule);
  const number = (value: number) => `float(${value.toExponential(9)})`;
  const slots = ["z", "c", ...constants.map(([x, y]) => `vec2(${number(x)}, ${number(y)})`)];
  const lines = steps.map(({ op, a, b }, i) => {
    slots.push(`s${i}`);
    return `vec2 s${i} = ${OWN_STEPS[op](slots[a], slots[b])};`;
  });
  const logLimit = Math.log(BAILOUT_SQUARED) / 2;
  const far = degree > 1 && degree < Infinity
    ? `smoothly(n, z, ${number(degree)})`
    : `float(n) + between(before, logSize(z), ${number(logLimit)})`;
  const settled = `
    float gap = length(z - was);
    if (gap < 1e-4) return float(n) + (n > 0 ? between(-log(gapBefore), -log(max(gap, 1e-30)), -log(1e-4)) : 0.0);
    gapBefore = gap;`;
  return OWN_HELP + orbit(`vec2 z = p;
  vec2 c = ${fixed ? "uConstant" : "p"};
  float before = max(0.0, logSize(z));
  float gapBefore = 1.0;`, `
    vec2 was = z;
    ${lines.join("\n    ")}
    z = ${slots[result]};
    if (gone(z) || !(dot(z, z) <= BAILOUT)) return ${far};
    before = max(0.0, logSize(z));${degree > 1 ? "" : settled}`);
}

/** The program for a fractal, or null if there is none. */
export function gpuProgram(kind: FractalKind, params: FractalParams): string | null {
  const formula = kind === "own" ? ownProgram(params) : FORMULAS[kind];
  return formula ? HEAD + formula + MAIN : null;
}

/** Whether a chip has enough digits for a picture. It may still turn out not to draw it well enough. */
export function suitsGpu({ kind, params, centerX, centerY, pixelSize, width, height, angle }: Omit<RenderRequest, "rowStart" | "rowEnd">): boolean {
  if ((kind !== "own" && !FORMULAS[kind]) || angle || params.sequence.length > MOST_LETTERS) return false;
  const reach = Math.max(1, Math.abs(centerX) + (width / 2) * pixelSize, Math.abs(centerY) + (height / 2) * pixelSize);
  return pixelSize >= FINEST * reach;
}

/** The order of A and B as bits, the first letter lowest. */
export function sequenceBits(sequence: string): number {
  return Array.from(sequence).reduce((bits, letter, i) => (letter === "B" ? bits | (1 << i) : bits), 0);
}

/** How different two values may be before a point counts as wrong. Colours change little in this. */
const CLOSE = 0.25;
/** With fewer clear points than this share, there is too little to judge by. */
const FEWEST_CLEAR = 0.1;

const alike = (a: number, b: number) => (a < 0) === (b < 0) && Math.abs(a - b) <= CLOSE;

/**
 * The share of points that a chip got right. `nearby` has the right values half a pixel further on. Where
 * those already differ, the picture is as good as noise and any value in it will do, so such points do not count.
 */
export function agreement(drawn: Float32Array, right: Float32Array, nearby: Float32Array): number {
  let clear = 0;
  let good = 0;
  for (let i = 0; i < right.length; i++) {
    if (!alike(right[i], nearby[i])) continue;
    clear++;
    if (alike(drawn[i], right[i])) good++;
  }
  return clear < FEWEST_CLEAR * right.length ? 0 : good / clear;
}
