/**
 * Fractal formulas. Plain arithmetic only: no React, no DOM.
 * Shared by the render worker, the image script and the unit tests.
 *
 * The imaginary axis always points up.
 */

export type FractalKind =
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
  | "lyapunov";

export interface FractalParams {
  /** The constant c of a Julia set. */
  juliaRe: number;
  juliaIm: number;
  /** The constant c of a Phoenix set, and how much of the step before last it adds. */
  phoenixC: number;
  phoenixP: number;
  /** The exponent of a Multibrot set, or the degree of z^n - 1 for Newton and Nova. */
  power: number;
  /** The order in which a Lyapunov fractal applies its two growth rates, in letters A and B. */
  sequence: string;
}

/** Returned for points that never escape, or never settle on a root. */
export const INSIDE = -1;

/** |z|² past which a point counts as escaped. Large, so that colours stay smooth. */
const BAILOUT_SQUARED = 65536;
const LOG_BAILOUT = Math.log(BAILOUT_SQUARED) / 2;

/** How close to a root Newton's method must get before it counts as settled. */
const NEWTON_EPSILON = 1e-4;
const LOG_NEWTON_EPSILON = Math.log(NEWTON_EPSILON);

/** How short a step of Nova must be to count as settled. */
const NOVA_EPSILON = 1e-5;

/** How close to 1 an orbit of Magnet must get to count as settled there. */
const MAGNET_EPSILON = 1e-4;
const LOG_MAGNET_EPSILON = Math.log(MAGNET_EPSILON);

/** Square root of the largest value that a Lyapunov fractal can give. */
const LYAPUNOV_DEPTH = 6;

/** Turns a whole escape step into a continuous value. */
function smooth(step: number, magnitudeSquared: number, power: number): number {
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

/** The escape value of one point, for every fractal except Newton. */
export function escapeValue(
  kind: Exclude<FractalKind, "newton">,
  x: number,
  y: number,
  params: FractalParams,
  maxIterations: number,
): number {
  switch (kind) {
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
  let i = 0;
  for (let row = request.rowStart; row < request.rowEnd; row++) {
    const y = centerY - (row + 0.5 - height / 2) * pixelSize;
    for (let col = 0; col < width; col++, i++) {
      const x = centerX + (col + 0.5 - width / 2) * pixelSize;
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
