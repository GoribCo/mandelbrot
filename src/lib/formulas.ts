/**
 * Fractal formulas. Plain arithmetic only: no React, no DOM.
 * Shared by the render worker, the image script and the unit tests.
 *
 * The imaginary axis always points up.
 */

import { programOf, runRule } from "./ownFormula.ts";

export type FractalKind =
  /** A formula that somebody typed in the explorer. It has no folder in contents/. */
  | "own"
  | "mandelbrot"
  | "julia"
  | "burning-ship"
  | "celtic"
  | "buffalo"
  | "tricorn"
  | "multibrot"
  | "phoenix"
  | "newton"
  | "nova"
  | "magnet"
  | "lyapunov"
  | "spider"
  | "lambda"
  | "perpendicular-ship"
  | "magnet-2"
  | "sine-julia"
  | "collatz"
  | "power-tower"
  | "biomorph"
  | "mcmullen"
  | "teardrop"
  | "cosine-mandelbrot"
  | "exponential-julia"
  | "glynn"
  | "apollonian-gasket"
  | "sierpinski-triangle"
  | "sierpinski-carpet"
  | "hexaflake"
  | "dragon-curve"
  | "barnsley-fern"
  | "koch-snowflake";

export interface FractalParams {
  /** The constant of a Julia set, or of another fractal that has one for the whole picture. */
  juliaRe: number;
  juliaIm: number;
  /** The constant c of a Phoenix set, and how much of the step before last it adds. */
  phoenixC: number;
  phoenixP: number;
  /** The exponent of a Multibrot set, or the degree of z^n - 1 for Newton and Nova. For a gasket, how many circles stand in the ring. For a flake, its corners. */
  power: number;
  /** The order in which a Lyapunov fractal applies its two growth rates, in letters A and B. */
  sequence: string;
  /** What "own" repeats, as it was typed. */
  rule: string;
  /** For "own": c is the constant above for the whole picture, as in a Julia set. Otherwise it is the point, as in the Mandelbrot set. */
  fixed: boolean;
}

/** Returned for points that never escape, or never settle on a root. */
export const INSIDE = -1;

/** |z|² past which a point counts as escaped. Large, so that colours stay smooth. */
export const BAILOUT_SQUARED = 65536;
const LOG_BAILOUT = Math.log(BAILOUT_SQUARED) / 2;

/** How close to a root Newton's method must get before it counts as settled. */
const NEWTON_EPSILON = 1e-4;
const LOG_NEWTON_EPSILON = Math.log(NEWTON_EPSILON);

/** For formulas that grow like e^z: they have escaped once the exponent passes this. */
const WAVE_LIMIT = 40;
const TOWER_LIMIT = 600;
/** Exponential Julia sets call a point gone once the real part of z passes this. */
export const EXPONENTIAL_LIMIT = 50;
export const GLYNN_POWER = 1.5;
const BIOMORPH_LIMIT = 10;
const KOCH_LIMIT = 2;
/** Contour lines between the middle of a circle or a hole and its edge. */
const RINGS = 3;
const LOG_3 = Math.log(3);
const HALF_ROOT_3 = Math.sqrt(3) / 2;
/** Pieces to try for one point of a shape made of copies. Only points in the thick of its edge come near it. */
const MOST_PIECES = 4000;
/** A piece that could bring the shape only this little nearer is left out. */
const CLOSE_ENOUGH = 0.99;

/** A whole escape step made continuous, where each step makes the next exponent about e^exponent. */
function smoothExponential(step: number, exponent: number, limit: number): number {
  const top = Math.log(limit);
  const part = Math.log(Math.log(exponent) / top) / Math.log(limit / top);
  return step + 1 - Math.min(1, part);
}

/** The value inside a circle or a hole: `depth` levels down, and `part` of the way from its middle to its edge. */
function shade(depth: number, part: number): number {
  return RINGS * (depth + 0.98 * part);
}

/** Says when an orbit comes back to an earlier value, or as near as makes no difference. */
function repeatCheck(): (step: number, x: number, y: number) => boolean {
  let savedX = NaN;
  let savedY = NaN;
  let nextSave = 16;
  return (step, x, y) => {
    if (Math.abs(x - savedX) + Math.abs(y - savedY) < 1e-14) return true;
    if (step === nextSave) {
      savedX = x;
      savedY = y;
      nextSave *= 2;
    }
    return false;
  };
}

/** How short a step of Nova must be to count as settled. */
const NOVA_EPSILON = 1e-5;

/** How close to 1 an orbit of Magnet must get to count as settled there. */
const MAGNET_EPSILON = 1e-4;
const LOG_MAGNET_EPSILON = Math.log(MAGNET_EPSILON);

/** Square root of the largest value that a Lyapunov fractal can give. */
const LYAPUNOV_DEPTH = 6;

/** Turns a whole escape step into a continuous value. */
export function smooth(step: number, magnitudeSquared: number, power: number): number {
  const ratio = Math.log(magnitudeSquared) / 2 / LOG_BAILOUT;
  return Math.max(0, step + 1 - Math.log(ratio) / Math.log(power));
}

/** z -> z² + c, starting from z. Used by the Mandelbrot and Julia sets. */
export function quadratic(
  zx: number,
  zy: number,
  cx: number,
  cy: number,
  maxIterations: number,
): number {
  let savedX = zx;
  let savedY = zy;
  let nextSave = 8;
  for (let n = 0; n < maxIterations; n++) {
    const x = zx * zx - zy * zy + cx;
    zy = 2 * zx * zy + cy;
    zx = x;
    const m = zx * zx + zy * zy;
    if (m > BAILOUT_SQUARED) return smooth(n, m, 2);
    // An orbit that lands exactly on an earlier value repeats for ever.
    if (zx === savedX && zy === savedY) return INSIDE;
    if (n === nextSave) {
      savedX = zx;
      savedY = zy;
      nextSave *= 2;
    }
  }
  return INSIDE;
}

export function mandelbrot(cx: number, cy: number, maxIterations: number): number {
  // The main cardioid and the period-2 disc never escape, so skip the loop.
  const y2 = cy * cy;
  const q = (cx - 0.25) * (cx - 0.25) + y2;
  if (q * (q + (cx - 0.25)) <= 0.25 * y2) return INSIDE;
  if ((cx + 1) * (cx + 1) + y2 <= 0.0625) return INSIDE;
  return quadratic(0, 0, cx, cy, maxIterations);
}

/**
 * z -> (|Re z| + i|Im z|)² + c, mirrored top to bottom. The mirror image is the
 * usual way to show it: the ship floats upright while the imaginary axis points up.
 */
export function burningShip(cx: number, cy: number, maxIterations: number): number {
  let zx = 0;
  let zy = 0;
  for (let n = 0; n < maxIterations; n++) {
    const x = zx * zx - zy * zy + cx;
    zy = -2 * Math.abs(zx * zy) + cy;
    zx = x;
    const m = zx * zx + zy * zy;
    if (m > BAILOUT_SQUARED) return smooth(n, m, 2);
  }
  return INSIDE;
}

/** z -> |Re z²| + i Im z² + c */
export function celtic(cx: number, cy: number, maxIterations: number): number {
  let zx = 0;
  let zy = 0;
  for (let n = 0; n < maxIterations; n++) {
    const x = Math.abs(zx * zx - zy * zy) + cx;
    zy = 2 * zx * zy + cy;
    zx = x;
    const m = zx * zx + zy * zy;
    if (m > BAILOUT_SQUARED) return smooth(n, m, 2);
  }
  return INSIDE;
}

/** z -> |Re z²| + i|Im z²| + c, mirrored top to bottom like the Burning Ship. */
export function buffalo(cx: number, cy: number, maxIterations: number): number {
  let zx = 0;
  let zy = 0;
  for (let n = 0; n < maxIterations; n++) {
    const x = Math.abs(zx * zx - zy * zy) + cx;
    zy = -2 * Math.abs(zx * zy) + cy;
    zx = x;
    const m = zx * zx + zy * zy;
    if (m > BAILOUT_SQUARED) return smooth(n, m, 2);
  }
  return INSIDE;
}

/**
 * z -> z² + c + p · (the value before z), for real c and p. The start is the pixel
 * with its two parts swapped, which stands the figure upright.
 */
export function phoenix(
  x: number,
  y: number,
  c: number,
  p: number,
  maxIterations: number,
): number {
  let zx = y;
  let zy = x;
  let previousX = 0;
  let previousY = 0;
  for (let n = 0; n < maxIterations; n++) {
    const nextX = zx * zx - zy * zy + c + p * previousX;
    const nextY = 2 * zx * zy + p * previousY;
    previousX = zx;
    previousY = zy;
    zx = nextX;
    zy = nextY;
    const m = zx * zx + zy * zy;
    if (m > BAILOUT_SQUARED) return smooth(n, m, 2);
  }
  return INSIDE;
}

/** z -> conj(z)² + c */
export function tricorn(cx: number, cy: number, maxIterations: number): number {
  let zx = 0;
  let zy = 0;
  for (let n = 0; n < maxIterations; n++) {
    const x = zx * zx - zy * zy + cx;
    zy = -2 * zx * zy + cy;
    zx = x;
    const m = zx * zx + zy * zy;
    if (m > BAILOUT_SQUARED) return smooth(n, m, 2);
  }
  return INSIDE;
}

/** z -> z^power + c, for a whole power of 2 or more. */
export function multibrot(
  cx: number,
  cy: number,
  power: number,
  maxIterations: number,
): number {
  let zx = 0;
  let zy = 0;
  for (let n = 0; n < maxIterations; n++) {
    let px = zx;
    let py = zy;
    for (let k = 1; k < power; k++) {
      const x = px * zx - py * zy;
      py = px * zy + py * zx;
      px = x;
    }
    zx = px + cx;
    zy = py + cy;
    const m = zx * zx + zy * zy;
    if (m > BAILOUT_SQUARED) return smooth(n, m, power);
  }
  return INSIDE;
}

export interface NewtonResult {
  /** Steps taken to settle, or INSIDE if it never did. */
  value: number;
  /** Which root it settled on, counted anticlockwise from 1. */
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

/** Nova: Newton's method on z^degree - 1, pushed off course by c at every step. Starts from 1. */
export function nova(cx: number, cy: number, degree: number, maxIterations: number): number {
  let zx = 1;
  let zy = 0;
  let last = Infinity;
  let savedX = NaN;
  let savedY = NaN;
  let nextSave = 16;
  for (let n = 0; n < maxIterations; n++) {
    let px = 1;
    let py = 0;
    for (let k = 1; k < degree; k++) {
      const x = px * zx - py * zy;
      py = px * zy + py * zx;
      px = x;
    }
    const m = px * px + py * py;
    if (m === 0) return INSIDE;
    const x = ((degree - 1) * zx + px / m) / degree + cx;
    const y = ((degree - 1) * zy - py / m) / degree + cy;
    const move = Math.hypot(x - zx, y - zy);
    if (move < NOVA_EPSILON) {
      if (last === Infinity) return 0;
      // How far through this step the moves became small enough.
      const part = move > 0 ? Math.log(last / NOVA_EPSILON) / Math.log(last / move) : 0;
      return n - 1 + part;
    }
    zx = x;
    zy = y;
    last = move;
    if (zx === savedX && zy === savedY) return INSIDE;
    if (n === nextSave) {
      savedX = zx;
      savedY = zy;
      nextSave *= 2;
    }
  }
  return INSIDE;
}

/**
 * Magnet, type 1: z -> ((z² + c - 1) / (2z + c - 2))². Orbits that escape and
 * orbits that settle on 1 both count as water, since those are the two states of the magnet. The rest is inside.
 */
export function magnet(cx: number, cy: number, maxIterations: number): number {
  let zx = 0;
  let zy = 0;
  let savedX = NaN;
  let savedY = NaN;
  let nextSave = 16;
  for (let n = 0; n < maxIterations; n++) {
    const topX = zx * zx - zy * zy + cx - 1;
    const topY = 2 * zx * zy + cy;
    const lowX = 2 * zx + cx - 2;
    const lowY = 2 * zy + cy;
    const low = lowX * lowX + lowY * lowY;
    if (low === 0) return n;
    const x = (topX * lowX + topY * lowY) / low;
    const y = (topY * lowX - topX * lowY) / low;
    zx = x * x - y * y;
    zy = 2 * x * y;
    const m = zx * zx + zy * zy;
    if (m > BAILOUT_SQUARED) return smooth(n, m, 2);
    const gap = Math.hypot(zx - 1, zy);
    // Each step squares the gap, near enough, which keeps this value smooth.
    if (gap < MAGNET_EPSILON) {
      return Math.max(0, n + 1 - Math.log2(Math.log(Math.max(gap, 1e-16)) / LOG_MAGNET_EPSILON));
    }
    if (zx === savedX && zy === savedY) return INSIDE;
    if (n === nextSave) {
      savedX = zx;
      savedY = zy;
      nextSave *= 2;
    }
  }
  return INSIDE;
}

/**
 * The Lyapunov exponent of x -> r x (1 - x), where r follows `sequence`: `a` for A and `b` for B.
 * Below zero the values settle down. Above zero they are chaotic.
 */
export function lyapunovExponent(a: number, b: number, sequence: string, steps: number): number {
  const rates = Array.from(sequence, (letter) => (letter === "B" ? b : a));
  const warmUp = Math.ceil(steps / 4);
  let x = 0.5;
  let sum = 0;
  let product = 1;
  for (let n = 0, k = 0; n < warmUp + steps; n++) {
    const rate = rates[k];
    k = k + 1 === rates.length ? 0 : k + 1;
    if (n >= warmUp) {
      product *= Math.abs(rate * (1 - 2 * x));
      // One logarithm for every 16 steps. Rates near 4 or below cannot overflow in that time.
      if ((n - warmUp) % 16 === 15) {
        sum += Math.log(product);
        product = 1;
      }
    }
    x = rate * x * (1 - x);
    if (!(Math.abs(x) < 1e6)) return Infinity;
  }
  return (sum + Math.log(product)) / steps;
}

/** Colours the settled part of a Lyapunov fractal by how firmly it settles. Chaos counts as inside. */
export function lyapunov(a: number, b: number, sequence: string, steps: number): number {
  const exponent = lyapunovExponent(a, b, sequence, steps);
  // Levels off, because the exponent has no lower limit.
  return exponent < 0 ? (LYAPUNOV_DEPTH * (1 - Math.exp(exponent * 1.2))) ** 2 : INSIDE;
}

/** Magnet, type 2: z -> ((z³ + 3(c-1)z + (c-1)(c-2)) / (3z² + 3(c-2)z + (c-1)(c-2) + 1))². Ends like type 1. */
export function magnet2(cx: number, cy: number, maxIterations: number): number {
  const kx = (cx - 1) * (cx - 2) - cy * cy;
  const ky = cy * (2 * cx - 3);
  let zx = 0;
  let zy = 0;
  const repeats = repeatCheck();
  for (let n = 0; n < maxIterations; n++) {
    const sx = zx * zx - zy * zy;
    const sy = 2 * zx * zy;
    const topX = sx * zx - sy * zy + 3 * ((cx - 1) * zx - cy * zy) + kx;
    const topY = sx * zy + sy * zx + 3 * ((cx - 1) * zy + cy * zx) + ky;
    const lowX = 3 * sx + 3 * ((cx - 2) * zx - cy * zy) + kx + 1;
    const lowY = 3 * sy + 3 * ((cx - 2) * zy + cy * zx) + ky;
    const low = lowX * lowX + lowY * lowY;
    if (low === 0) return n;
    const x = (topX * lowX + topY * lowY) / low;
    const y = (topY * lowX - topX * lowY) / low;
    zx = x * x - y * y;
    zy = 2 * x * y;
    const m = zx * zx + zy * zy;
    if (m > BAILOUT_SQUARED) return smooth(n, m, 2);
    const gap = Math.hypot(zx - 1, zy);
    if (gap < MAGNET_EPSILON) {
      // Each step cubes the gap here, near enough.
      return Math.max(0, n + 1 - Math.log(Math.log(Math.max(gap, 1e-16)) / LOG_MAGNET_EPSILON) / LOG_3);
    }
    if (repeats(n, zx, zy)) return INSIDE;
  }
  return INSIDE;
}

/** Spider: z -> z² + c, then c -> c/2 + z. Both start from the pixel's c. */
export function spider(cx: number, cy: number, maxIterations: number): number {
  let kx = cx;
  let ky = cy;
  let zx = 0;
  let zy = 0;
  for (let n = 0; n < maxIterations; n++) {
    const x = zx * zx - zy * zy + kx;
    zy = 2 * zx * zy + ky;
    zx = x;
    kx = kx / 2 + zx;
    ky = ky / 2 + zy;
    const m = zx * zx + zy * zy;
    if (m > BAILOUT_SQUARED) return smooth(n, m, 2);
  }
  return INSIDE;
}

/** Lambda: z -> l z (1 - z) from 1/2, the only point where the formula turns back. */
export function lambda(lx: number, ly: number, maxIterations: number): number {
  let zx = 0.5;
  let zy = 0;
  const repeats = repeatCheck();
  for (let n = 0; n < maxIterations; n++) {
    const x = zx - zx * zx + zy * zy;
    const y = zy - 2 * zx * zy;
    zx = lx * x - ly * y;
    zy = lx * y + ly * x;
    const m = zx * zx + zy * zy;
    if (m > BAILOUT_SQUARED) return smooth(n, m, 2);
    if (repeats(n, zx, zy)) return INSIDE;
  }
  return INSIDE;
}

/** Perpendicular Burning Ship: the Mandelbrot rule with only the imaginary part made positive. */
export function perpendicularShip(cx: number, cy: number, maxIterations: number): number {
  let zx = 0;
  let zy = 0;
  const repeats = repeatCheck();
  for (let n = 0; n < maxIterations; n++) {
    const x = zx * zx - zy * zy + cx;
    zy = 2 * zx * Math.abs(zy) + cy;
    zx = x;
    const m = zx * zx + zy * zy;
    if (m > BAILOUT_SQUARED) return smooth(n, m, 2);
    if (repeats(n, zx, zy)) return INSIDE;
  }
  return INSIDE;
}

/** z -> c sin z, starting from z. Escapes up or down, where the sine grows without limit. */
export function sineJulia(zx: number, zy: number, cx: number, cy: number, maxIterations: number): number {
  const repeats = repeatCheck();
  for (let n = 0; n < maxIterations; n++) {
    const height = Math.abs(zy);
    if (height > WAVE_LIMIT) return smoothExponential(n, height, WAVE_LIMIT);
    const x = Math.sin(zx) * Math.cosh(zy);
    const y = Math.cos(zx) * Math.sinh(zy);
    zx = cx * x - cy * y;
    zy = cx * y + cy * x;
    if (repeats(n, zx, zy)) return INSIDE;
  }
  return INSIDE;
}

/** The Collatz rule carried over to every complex number: z -> (2 + 7z - (2 + 5z) cos(pi z)) / 4. */
export function collatz(zx: number, zy: number, maxIterations: number): number {
  const repeats = repeatCheck();
  for (let n = 0; n < maxIterations; n++) {
    const height = Math.PI * Math.abs(zy);
    if (height > WAVE_LIMIT) return smoothExponential(n, height, WAVE_LIMIT);
    if (Math.abs(zx) > 1e12) return n;
    const cosX = Math.cos(Math.PI * zx) * Math.cosh(Math.PI * zy);
    const cosY = -Math.sin(Math.PI * zx) * Math.sinh(Math.PI * zy);
    const kx = 2 + 5 * zx;
    const ky = 5 * zy;
    const x = (2 + 7 * zx - (kx * cosX - ky * cosY)) / 4;
    zy = (7 * zy - (kx * cosY + ky * cosX)) / 4;
    zx = x;
    if (repeats(n, zx, zy)) return INSIDE;
  }
  return INSIDE;
}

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

/**
 * Biomorph: z -> z^power + c until z is far away. Points that leave close to an axis,
 * with either part still small, are the creature and count as inside.
 */
export function biomorph(zx: number, zy: number, cx: number, cy: number, power: number, maxIterations: number): number {
  for (let n = 0; n < maxIterations; n++) {
    const m = zx * zx + zy * zy;
    if (m > BIOMORPH_LIMIT ** 2) {
      if (Math.abs(zx) < BIOMORPH_LIMIT || Math.abs(zy) < BIOMORPH_LIMIT) return INSIDE;
      return Math.max(0, n + 1 - Math.log(Math.log(m) / 2 / Math.log(BIOMORPH_LIMIT)) / Math.log(power));
    }
    let px = zx;
    let py = zy;
    for (let k = 1; k < power; k++) {
      const x = px * zx - py * zy;
      py = px * zy + py * zx;
      px = x;
    }
    zx = px + cx;
    zy = py + cy;
  }
  return INSIDE;
}

/** McMullen: z -> z^power + l / z^power, starting from z. Points near zero are thrown outwards. */
export function mcmullen(zx: number, zy: number, lx: number, ly: number, power: number, maxIterations: number): number {
  const repeats = repeatCheck();
  for (let n = 0; n < maxIterations; n++) {
    let px = zx;
    let py = zy;
    for (let k = 1; k < power; k++) {
      const x = px * zx - py * zy;
      py = px * zy + py * zx;
      px = x;
    }
    const m = px * px + py * py;
    if (m === 0) return n;
    zx = px + (lx * px + ly * py) / m;
    zy = py + (ly * px - lx * py) / m;
    const size = zx * zx + zy * zy;
    if (size > BAILOUT_SQUARED) return smooth(n, Math.min(size, 1e300), power);
    if (repeats(n, zx, zy)) return INSIDE;
  }
  return INSIDE;
}

/** The Mandelbrot set turned inside out: each pixel stands for c = 1 / pixel. */
export function teardrop(x: number, y: number, maxIterations: number): number {
  const m = x * x + y * y;
  return m === 0 ? 0 : mandelbrot(x / m, -y / m, maxIterations);
}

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

/** z -> c e^z, starting from z. Escapes to the right, where the exponential grows without limit. */
export function exponentialJulia(zx: number, zy: number, cx: number, cy: number, maxIterations: number): number {
  const repeats = repeatCheck();
  for (let n = 0; n < maxIterations; n++) {
    if (zx > EXPONENTIAL_LIMIT) return smoothExponential(n, zx, EXPONENTIAL_LIMIT);
    const size = Math.exp(zx);
    const x = size * Math.cos(zy);
    const y = size * Math.sin(zy);
    zx = cx * x - cy * y;
    zy = cx * y + cy * x;
    if (repeats(n, zx, zy)) return INSIDE;
  }
  return INSIDE;
}

/** z -> z^1.5 + c, starting from z, with the main value of the root. */
export function glynn(zx: number, zy: number, cx: number, cy: number, maxIterations: number): number {
  const repeats = repeatCheck();
  for (let n = 0; n < maxIterations; n++) {
    const size = Math.hypot(zx, zy) ** GLYNN_POWER;
    const angle = Math.atan2(zy, zx) * GLYNN_POWER;
    zx = size * Math.cos(angle) + cx;
    zy = size * Math.sin(angle) + cy;
    const m = zx * zx + zy * zy;
    if (m > BAILOUT_SQUARED) return smooth(n, m, GLYNN_POWER);
    if (repeats(n, zx, zy)) return INSIDE;
  }
  return INSIDE;
}

/**
 * A gasket: a ring of equal circles inside a circle of radius 1, one more in the middle,
 * and ever smaller ones in the gaps. Each gap has three sides, and one circle crosses all
 * three at right angles. Turning the gap inside out through that circle lands on the rest
 * of the picture, so the number of turns needed to land in a first circle is the depth.
 */
export function gasket(x: number, y: number, count: number, maxLevels: number): number {
  const half = Math.PI / count;
  const ring = Math.sin(half) / (1 + Math.sin(half));
  const middle = 1 - 2 * ring;
  const outerCentre = 1 / Math.cos(half);
  const outerSquared = Math.tan(half) ** 2;
  for (let n = 0; n <= maxLevels; n++) {
    const size = Math.hypot(x, y);
    if (size >= 1) return shade(n, 1 / size);
    if (size <= middle) return shade(n, size / middle);
    // The first circle stands at the top.
    const turn = (Math.atan2(y, x) - Math.PI / 2) / (2 * half);
    const circle = Math.PI / 2 + Math.round(turn) * 2 * half;
    const away = Math.hypot(x - (1 - ring) * Math.cos(circle), y - (1 - ring) * Math.sin(circle));
    if (away <= ring) return shade(n, away / ring);
    const gap = Math.PI / 2 + (Math.floor(turn) + 0.5) * 2 * half;
    let scale = 1;
    let dx = x - outerCentre * Math.cos(gap);
    let dy = y - outerCentre * Math.sin(gap);
    if (dx * dx + dy * dy > outerSquared) {
      scale = middle;
      dx = x - middle * outerCentre * Math.cos(gap);
      dy = y - middle * outerCentre * Math.sin(gap);
    }
    const factor = (outerSquared * scale * scale) / (dx * dx + dy * dy);
    x = scale * outerCentre * Math.cos(gap) + dx * factor;
    y = scale * outerCentre * Math.sin(gap) + dy * factor;
  }
  return INSIDE;
}

/** Sierpinski carpet on the square from -1 to 1. The value is the size order of the hole a point is in. */
export function carpet(x: number, y: number, maxLevels: number): number {
  const reach = Math.max(Math.abs(x), Math.abs(y));
  if (reach > 1) return shade(0, 1 / reach);
  let u = Math.abs(x);
  let v = Math.abs(y);
  for (let n = 1; n <= maxLevels; n++) {
    // u and v are distances from the middle of a square of half-width 1.
    if (u < 1 / 3 && v < 1 / 3) return shade(n, 3 * Math.max(u, v));
    u = Math.abs(u < 1 / 3 ? 3 * u : 3 * u - 2);
    v = Math.abs(v < 1 / 3 ? 3 * v : 3 * v - 2);
  }
  return INSIDE;
}

/** Sierpinski triangle with corners 1 from the centre. The value is the size order of the hole a point is in. */
export function triangle(x: number, y: number, maxLevels: number): number {
  // How near the point is to each corner, from 0 on the far side to 1 at the corner. They add up to 1.
  let a = (1 + 2 * y) / 3;
  let b = (1 - y + 2 * HALF_ROOT_3 * x) / 3;
  let c = (1 - y - 2 * HALF_ROOT_3 * x) / 3;
  const low = Math.min(a, b, c);
  if (low < 0) return shade(0, 1 / (1 - 3 * low));
  for (let n = 1; n <= maxLevels; n++) {
    const high = Math.max(a, b, c);
    if (high < 0.5) return shade(n, 6 * high - 2);
    a = a >= 0.5 ? 2 * a - 1 : 2 * a;
    b = b >= 0.5 ? 2 * b - 1 : 2 * b;
    c = c >= 0.5 ? 2 * c - 1 : 2 * c;
  }
  return INSIDE;
}

/**
 * A flake: a regular shape with `corners` corners, 1 from the centre, replaced by smaller copies that
 * stand in its corners and just touch. With 5 or 6 corners, one more fits exactly in the middle.
 */
export function flake(x: number, y: number, corners: number, maxLevels: number): number {
  const half = Math.PI / corners;
  const inner = Math.cos(half);
  let sum = 1;
  for (let k = 1; k <= Math.floor(corners / 4); k++) sum += Math.cos(2 * k * half);
  const size = 1 / (2 * sum);
  // The middle one of five stands on its head.
  const middle = corners === 6 ? 1 : corners === 5 ? -1 : 0;
  /** 0 at the centre and 1 on the sides. The first corner is at the top. */
  const reach = (u: number, v: number) => {
    const side = Math.atan2(v, u) - Math.PI / 2 - half;
    return (Math.hypot(u, v) * Math.cos(side - Math.round(side / (2 * half)) * 2 * half)) / inner;
  };
  const first = reach(x, y);
  if (first > 1) return shade(0, 1 / first);
  for (let n = 1; n <= maxLevels; n++) {
    const corner = Math.PI / 2 + Math.round((Math.atan2(y, x) - Math.PI / 2) / (2 * half)) * 2 * half;
    let u = (x - (1 - size) * Math.cos(corner)) / size;
    let v = (y - (1 - size) * Math.sin(corner)) / size;
    let near = reach(u, v);
    if (middle) {
      const inMiddle = reach((middle * x) / size, (middle * y) / size);
      if (inMiddle < near) {
        u = (middle * x) / size;
        v = (middle * y) / size;
        near = inMiddle;
      }
    }
    if (near > 1) return shade(n, 1 / near);
    x = u;
    y = v;
  }
  return INSIDE;
}

/** Where a copy of the whole shape lands: (x, y) goes to (a x + b y + e, c x + d y + f). */
type Copy = readonly [a: number, b: number, c: number, d: number, e: number, f: number];

/**
 * A shape made of smaller copies of itself, inside a box from (left, bottom) to (right, top)
 * and with (pointX, pointY) as one of its points. Finds how near
 * the shape is by following the point back into each copy, and leaves out copies too far away to matter.
 * The value grows by 1.5 each time the shape is 3 times nearer. `extra` is the distance to a part that is not a copy.
 */
function shapeOfCopies(copies: readonly Copy[], [left, bottom, right, top]: readonly [number, number, number, number], [pointX, pointY]: readonly [number, number], extra?: (x: number, y: number) => number) {
  const back = copies.map(([a, b, c, d, e, f]) => {
    const area = a * d - b * c;
    return { a: d / area, b: -b / area, c: -c / area, d: a / area, e, f, size: Math.sqrt(Math.abs(area)) };
  });
  const [centreX, centreY] = [(left + right) / 2, (bottom + top) / 2];
  const [halfWidth, halfHeight] = [(right - left) / 2, (top - bottom) / 2];
  const radius = Math.max(halfWidth, halfHeight);
  /** From a point to the box. Negative inside it. */
  const toBox = (x: number, y: number) => {
    const across = Math.abs(x - centreX) - halfWidth;
    const up = Math.abs(y - centreY) - halfHeight;
    return across > 0 && up > 0 ? Math.sqrt(across * across + up * up) : Math.max(across, up);
  };
  // Pieces still to try: x, y, size and the least distance they can have.
  const stack = new Float64Array(4 * copies.length * 200);
  let lastX = NaN;
  let lastY = NaN;
  let lastDistance = 0;

  /** How near the shape is, or 0 on it. Leaves out everything further than `within`, and gives Infinity if nothing is nearer. */
  const nearest = (x: number, y: number, finest: number, within: number): number => {
    let best = Infinity;
    let limit = within;
    let top = 4;
    stack[0] = x;
    stack[1] = y;
    stack[2] = 1;
    stack[3] = toBox(x, y);
    for (let tried = 0; top > 0; tried++) {
      if (tried > MOST_PIECES) return 0;
      top -= 4;
      const px = stack[top];
      const py = stack[top + 1];
      const size = stack[top + 2];
      const distance = stack[top + 3];
      if (distance >= limit) continue;
      const last = size * radius < finest;
      if (last && distance <= 0) return 0;
      const dx = px - pointX;
      const dy = py - pointY;
      best = Math.min(best, size * Math.sqrt(dx * dx + dy * dy));
      if (last) continue;
      if (extra) {
        const away = size * extra(px, py);
        // A bare line would be too thin to see.
        if (away < 2 * finest) return 0;
        best = Math.min(best, away);
      }
      limit = Math.min(limit, best * CLOSE_ENOUGH);
      const from = top;
      for (const copy of back) {
        const u = px - copy.e;
        const v = py - copy.f;
        const nextX = copy.a * u + copy.b * v;
        const nextY = copy.c * u + copy.d * v;
        const nextSize = size * copy.size;
        const next = nextSize * toBox(nextX, nextY);
        if (next >= limit) continue;
        // The nearest goes on top, to be tried first.
        let at = top;
        for (; at > from && stack[at - 1] < next; at -= 4) for (let k = 0; k < 4; k++) stack[at + k] = stack[at + k - 4];
        stack[at] = nextX;
        stack[at + 1] = nextY;
        stack[at + 2] = nextSize;
        stack[at + 3] = next;
        top += 4;
      }
    }
    return best;
  };

  return (x: number, y: number, maxLevels: number): number => {
    const finest = radius * 2 ** -maxLevels;
    // Pictures go pixel by pixel, and the shape cannot be much further away than it was from the pixel before.
    const moved = Math.hypot(x - lastX, y - lastY);
    const within = 1.5 * (lastDistance + moved + 3 * finest);
    let distance = nearest(x, y, finest, Number.isNaN(within) ? Infinity : within);
    if (distance > within) distance = nearest(x, y, finest, Infinity);
    lastX = x;
    lastY = y;
    lastDistance = distance;
    return distance === 0 ? INSIDE : Math.max(0, 4 - (1.5 * Math.log(distance / radius)) / LOG_3);
  };
}

/** Heighway's dragon, from 0 to 1. */
export const dragon = shapeOfCopies([[0.5, -0.5, 0.5, 0.5, 0, 0], [-0.5, -0.5, 0.5, -0.5, 1, 0]], [-1 / 3, -1 / 3, 7 / 6, 1], [0.6, 0.2]);

/** Barnsley's fern. Its fourth rule flattens the whole fern to a stem from (0, 0) to (0, 1.6). */
export const fern = shapeOfCopies(
  [[0.85, 0.04, -0.04, 0.85, 0, 1.6], [0.2, -0.26, 0.23, 0.22, 0, 1.6], [-0.15, 0.28, 0.26, 0.24, 0, 0.44]],
  [-2.2, 0, 2.7, 10], [0.308, 5.09],
  (x, y) => Math.hypot(x, y - Math.max(0, Math.min(1.6, y))),
);

/** Koch snowflake, from a triangle with corners 1 from the centre. The value grows by 1 each time the coast is 3 times nearer. */
export function koch(x: number, y: number, maxLevels: number): number {
  // Turn the point to the lower side of the triangle, then measure along and out from that side.
  const third = (2 * Math.PI) / 3;
  const angle = Math.round((Math.atan2(y, x) + Math.PI / 2) / third) * -third;
  const side = Math.sqrt(3);
  let u = Math.abs((x * Math.cos(angle) - y * Math.sin(angle)) / side);
  let v = -(x * Math.sin(angle) + y * Math.cos(angle) + 0.5) / side;
  for (let n = 0; n <= maxLevels; n++) {
    // u runs from 0 in the middle of a side of length 1 to 1/2 at its end.
    if (v <= 0) return INSIDE;
    const far = Math.hypot(u, v);
    if (far > KOCH_LIMIT) return Math.max(0, n + 1 - Math.log(far / KOCH_LIMIT) / LOG_3);
    // Fold the bump's slope onto the flat third beside it. The fold passes through their shared corner.
    const du = u - 1 / 6;
    const over = v * 0.5 - du * HALF_ROOT_3;
    let fu = du;
    let fv = v;
    if (over > 0) {
      fu += 2 * over * HALF_ROOT_3;
      fv -= over;
    }
    u = Math.abs(3 * (fu - 1 / 6));
    v = 3 * fv;
  }
  return INSIDE;
}

/** How short a step of somebody's own formula must be to count as settled. */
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

/** How far on the way from one value to the next a limit lies, from 0 to 1. This joins up the bands of colour of any formula. */
function between(from: number, to: number, limit: number): number {
  const part = (limit - from) / (to - from);
  return part > 0 ? Math.min(1, part) : 0;
}

/** The escape value of one point, for every fractal except Newton. */
export function escapeValue(
  kind: Exclude<FractalKind, "newton">,
  x: number,
  y: number,
  params: FractalParams,
  maxIterations: number,
): number {
  switch (kind) {
    case "own":
      return params.fixed ? ownValue(params.rule, x, y, params.juliaRe, params.juliaIm, maxIterations) : ownValue(params.rule, x, y, x, y, maxIterations);
    case "mandelbrot":
      return mandelbrot(x, y, maxIterations);
    case "julia":
      return quadratic(x, y, params.juliaRe, params.juliaIm, maxIterations);
    case "burning-ship":
      return burningShip(x, y, maxIterations);
    case "celtic":
      return celtic(x, y, maxIterations);
    case "buffalo":
      return buffalo(x, y, maxIterations);
    case "phoenix":
      return phoenix(x, y, params.phoenixC, params.phoenixP, maxIterations);
    case "tricorn":
      return tricorn(x, y, maxIterations);
    case "multibrot":
      return multibrot(x, y, params.power, maxIterations);
    case "nova":
      return nova(x, y, params.power, maxIterations);
    case "magnet":
      return magnet(x, y, maxIterations);
    case "lyapunov":
      return lyapunov(x, y, params.sequence, maxIterations);
    case "spider":
      return spider(x, y, maxIterations);
    case "lambda":
      return lambda(x, y, maxIterations);
    case "perpendicular-ship":
      return perpendicularShip(x, y, maxIterations);
    case "magnet-2":
      return magnet2(x, y, maxIterations);
    case "sine-julia":
      return sineJulia(x, y, params.juliaRe, params.juliaIm, maxIterations);
    case "collatz":
      return collatz(x, y, maxIterations);
    case "power-tower":
      return powerTower(x, y, maxIterations);
    case "biomorph":
      return biomorph(x, y, params.juliaRe, params.juliaIm, params.power, maxIterations);
    case "mcmullen":
      return mcmullen(x, y, params.juliaRe, params.juliaIm, params.power, maxIterations);
    case "teardrop":
      return teardrop(x, y, maxIterations);
    case "cosine-mandelbrot":
      return cosineMandelbrot(x, y, maxIterations);
    case "exponential-julia":
      return exponentialJulia(x, y, params.juliaRe, params.juliaIm, maxIterations);
    case "glynn":
      return glynn(x, y, params.juliaRe, params.juliaIm, maxIterations);
    case "sierpinski-triangle":
      return triangle(x, y, maxIterations);
    case "hexaflake":
      return flake(x, y, params.power, maxIterations);
    case "dragon-curve":
      return dragon(x, y, maxIterations);
    case "barnsley-fern":
      return fern(x, y, maxIterations);
    case "apollonian-gasket":
      return gasket(x, y, params.power, maxIterations);
    case "sierpinski-carpet":
      return carpet(x, y, maxIterations);
    case "koch-snowflake":
      return koch(x, y, maxIterations);
  }
}

export interface RenderRequest {
  kind: FractalKind;
  params: FractalParams;
  maxIterations: number;
  /** Centre of the whole picture. */
  centerX: number;
  centerY: number;
  /** Size of one pixel on the plane. */
  pixelSize: number;
  width: number;
  height: number;
  /** The rows to compute: rowStart up to, not including, rowEnd. */
  rowStart: number;
  rowEnd: number;
  /** Degrees that the picture is turned clockwise about its centre. */
  angle?: number;
}

/** What a distance to the right, and one upwards, in a turned picture are on the plane: [cos, sin]. Quarter turns are exact. */
export function turnOf(angle = 0): [number, number] {
  const quarters = (((angle / 90) % 4) + 4) % 4;
  if (Number.isInteger(quarters)) return [[1, 0], [0, 1], [-1, 0], [0, -1]][quarters] as [number, number];
  const radians = (angle * Math.PI) / 180;
  return [Math.cos(radians), Math.sin(radians)];
}

export interface RenderedRows {
  values: Float32Array<ArrayBuffer>;
  roots: Uint8Array<ArrayBuffer>;
}

/** Computes a band of rows of a picture. */
export function renderRows(request: RenderRequest): RenderedRows {
  const { kind, params, maxIterations, centerX, centerY, pixelSize, width, height } = request;
  const rows = request.rowEnd - request.rowStart;
  const values = new Float32Array(width * rows);
  const roots = new Uint8Array(width * rows);
  const [cos, sin] = turnOf(request.angle);
  let i = 0;
  for (let row = request.rowStart; row < request.rowEnd; row++) {
    const up = -(row + 0.5 - height / 2) * pixelSize;
    for (let col = 0; col < width; col++, i++) {
      const right = (col + 0.5 - width / 2) * pixelSize;
      const x = centerX + right * cos - up * sin;
      const y = centerY + right * sin + up * cos;
      if (kind === "newton") {
        const result = newton(x, y, params.power, maxIterations);
        values[i] = result.value;
        roots[i] = result.root;
      } else {
        values[i] = escapeValue(kind, x, y, params, maxIterations);
      }
    }
  }
  return { values, roots };
}

/** The first points z0, z1, z2... visited under z -> z² + c from 0. */
export function orbit(cx: number, cy: number, steps: number): Array<[number, number]> {
  const points: Array<[number, number]> = [[0, 0]];
  let zx = 0;
  let zy = 0;
  for (let n = 0; n < steps; n++) {
    const x = zx * zx - zy * zy + cx;
    zy = 2 * zx * zy + cy;
    zx = x;
    points.push([zx, zy]);
    if (zx * zx + zy * zy > 16) break;
  }
  return points;
}
