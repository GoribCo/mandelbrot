/**
 * Zooming past the digits of ordinary numbers, for z -> z² + c. One orbit near the picture is
 * worked out exactly. Every pixel then follows only its tiny difference from that orbit, for
 * which ordinary numbers are enough. No React, no DOM.
 */
import { renderRows, turnOf, type RenderedRows, type RenderRequest } from "../fractals/render.ts";
import { BAILOUT_SQUARED, INSIDE, smooth } from "../fractals/tools/escape.ts";
import { multiply, toNumber, type Fixed } from "./fixed.ts";

/** An exact orbit, rounded for use, that grows when more steps are needed. */
class Orbit {
  /** Real and imaginary parts in turn. Entry 0 is the start. */
  points = new Float64Array(2048);
  /** Number of the last point. */
  last = 0;
  /** It has left for good, so there are no more points. */
  escaped = false;
  readonly startX: Fixed;
  readonly startY: Fixed;
  private readonly cx: Fixed;
  private readonly cy: Fixed;
  private zx: Fixed;
  private zy: Fixed;

  constructor(startX: Fixed, startY: Fixed, cx: Fixed, cy: Fixed) {
    this.startX = this.zx = startX;
    this.startY = this.zy = startY;
    this.cx = cx;
    this.cy = cy;
    this.points[0] = toNumber(startX);
    this.points[1] = toNumber(startY);
  }

  grow(steps: number): void {
    if (this.escaped || this.last >= steps) return;
    if (this.points.length < 2 * steps + 2) {
      const longer = new Float64Array(2 * steps + 2);
      longer.set(this.points);
      this.points = longer;
    }
    while (this.last < steps && !this.escaped) {
      const x = multiply(this.zx + this.zy, this.zx - this.zy) + this.cx;
      this.zy = 2n * multiply(this.zx, this.zy) + this.cy;
      this.zx = x;
      const i = ++this.last * 2;
      const zx = (this.points[i] = toNumber(this.zx));
      const zy = (this.points[i + 1] = toNumber(this.zy));
      this.escaped = zx * zx + zy * zy > BAILOUT_SQUARED;
    }
  }
}

/** How small the part left out of a shortcut must be, next to the part kept. */
const PRECISION = 2 ** -30;
/** How closely, for its size, a point must return to where it was to count as looping. */
const SETTLED = 1e-11;
/** Numbers in each shortcut: A and B, both complex, and the square of the reach. */
const FIELDS = 5;

/**
 * Shortcuts along an orbit. While a difference d is within reach, 2^level steps from a point
 * turn it into A·d + B·dc. This is Zhuoran's "bilinear approximation".
 */
class Shortcuts {
  /** By level. Shortcut j of a level starts at point 1 + j·2^level. */
  readonly levels: Float64Array[] = [];
  readonly steps: number;
  readonly spread: number;

  constructor(orbit: Orbit, steps: number, spread: number) {
    this.steps = steps;
    this.spread = spread;
    const { points } = orbit;
    let count = Math.max(0, Math.min(orbit.last, steps) - 1);
    let level = new Float64Array(count * FIELDS);
    for (let j = 0; j < count; j++) {
      const ax = 2 * points[2 * j + 2];
      const ay = 2 * points[2 * j + 3];
      const o = j * FIELDS;
      level[o] = ax;
      level[o + 1] = ay;
      level[o + 2] = 1;
      level[o + 4] = PRECISION * PRECISION * (ax * ax + ay * ay);
    }
    while (count > 0) {
      this.levels.push(level);
      count >>= 1;
      const next = new Float64Array(count * FIELDS);
      for (let j = 0; j < count; j++) {
        const p = 2 * j * FIELDS;
        const q = p + FIELDS;
        const ax = level[p], ay = level[p + 1], bx = level[p + 2], by = level[p + 3];
        const cx = level[q], cy = level[q + 1], dx = level[q + 2], dy = level[q + 3];
        const room = Math.max(0, Math.sqrt(level[q + 4]) - Math.sqrt(bx * bx + by * by) * spread);
        const reach = Math.min(Math.sqrt(level[p + 4]), room / Math.sqrt(ax * ax + ay * ay));
        // Also skips products that have grown too large for a number.
        if (!(reach > 0)) continue;
        const o = j * FIELDS;
        next[o] = cx * ax - cy * ay;
        next[o + 1] = cx * ay + cy * ax;
        next[o + 2] = cx * bx - cy * by + dx;
        next[o + 3] = cx * by + cy * bx + dy;
        next[o + 4] = reach * reach;
      }
      level = next;
    }
  }
}

export interface DeepRequest {
  /** The exact centre of the whole picture. */
  x: Fixed;
  y: Fixed;
  /** The exact constant of a Julia set. Without one, this is the Mandelbrot set. */
  constant?: { x: Fixed; y: Fixed };
}

/** Kept between calls, as the strips of a picture, and pictures close together, share them. */
let nearby: Orbit | null = null;
let critical: Orbit | null = null;
let nearbyConstant: { x: Fixed; y: Fixed } | undefined;
const shortcutsFor = new WeakMap<Orbit, Shortcuts>();

/** The shortcuts for differences dc up to `spread`. */
function shortcuts(orbit: Orbit, steps: number, spread: number): Float64Array[] {
  const known = shortcutsFor.get(orbit);
  if (known && known.steps === steps && known.spread >= spread && known.spread <= spread * 4) return known.levels;
  const made = new Shortcuts(orbit, steps, spread * 2);
  shortcutsFor.set(orbit, made);
  return made.levels;
}

const sameConstant = (a?: { x: Fixed; y: Fixed }, b?: { x: Fixed; y: Fixed }) => a?.x === b?.x && a?.y === b?.y;

/** How far from the picture, in picture sizes, an orbit may start and still serve it. */
const NEAR = 64;

/** Returns the value of the pixel at an offset from the centre, for a picture of about `size`. */
export function deepPicture(
  { x, y, constant }: DeepRequest,
  size: number,
  maxIterations: number,
): (offsetX: number, offsetY: number) => number {
  const julia = constant !== undefined;
  if (!nearby || !sameConstant(constant, nearbyConstant) ||
    Math.hypot(toNumber(x - nearby.startX), toNumber(y - nearby.startY)) > NEAR * size) {
    // The Mandelbrot orbit starts from c, which is its first point after 0.
    nearby = constant ? new Orbit(x, y, constant.x, constant.y) : new Orbit(x, y, x, y);
    critical = constant ? new Orbit(0n, 0n, constant.x, constant.y) : new Orbit(0n, 0n, x, y);
    nearbyConstant = constant;
  }
  const main = critical!;
  main.grow(maxIterations);
  if (julia) nearby.grow(maxIterations);
  const shiftX = toNumber(x - nearby.startX);
  const shiftY = toNumber(y - nearby.startY);
  const spread = julia ? 0 : Math.hypot(shiftX, shiftY) + size;
  const mainLevels = shortcuts(main, maxIterations, spread);
  const startOrbit = julia ? nearby : main;
  const startLevels = julia ? shortcuts(nearby, maxIterations, 0) : mainLevels;

  return (offsetX, offsetY) => {
    const px = shiftX + offsetX;
    const py = shiftY + offsetY;
    const cx = julia ? 0 : px;
    const cy = julia ? 0 : py;
    let dx = julia ? px : 0;
    let dy = julia ? py : 0;
    let { points, last } = startOrbit;
    let levels = startLevels;
    let m = 0;
    let n = 0;
    // Where an earlier new start was, to notice a point that has settled into a loop.
    let savedX = Infinity;
    let savedY = 0;
    let starts = 0;
    let nextSave = 1;
    while (n < maxIterations) {
      const size2 = dx * dx + dy * dy;
      let taken = false;
      if (m > 0) {
        // The longest shortcut that starts here and holds for this difference.
        let best = -1;
        for (let level = 0, at = m - 1; level < levels.length; level++, at >>= 1) {
          const j = at * FIELDS;
          if (j >= levels[level].length || !(size2 < levels[level][j + 4]) || n + (1 << level) > maxIterations) break;
          best = level;
          if (at & 1) break;
        }
        if (best >= 0) {
          const table = levels[best];
          const j = ((m - 1) >> best) * FIELDS;
          const nx = table[j] * dx - table[j + 1] * dy + table[j + 2] * cx - table[j + 3] * cy;
          dy = table[j] * dy + table[j + 1] * dx + table[j + 2] * cy + table[j + 3] * cx;
          dx = nx;
          m += 1 << best;
          n += 1 << best;
          taken = true;
        }
      }
      if (!taken) {
        const zx = 2 * points[2 * m] + dx;
        const zy = 2 * points[2 * m + 1] + dy;
        const nx = zx * dx - zy * dy + cx;
        dy = zx * dy + zy * dx + cy;
        dx = nx;
        m++;
        n++;
      }
      const zx = points[2 * m] + dx;
      const zy = points[2 * m + 1] + dy;
      const z2 = zx * zx + zy * zy;
      if (z2 > BAILOUT_SQUARED) return smooth(n - 1, z2, 2);
      // Start again from 0 where the difference is no longer the small part, or the orbit ends.
      if (m >= last || z2 <= dx * dx + dy * dy) {
        if (Math.abs(zx - savedX) + Math.abs(zy - savedY) <= SETTLED * (Math.abs(zx) + Math.abs(zy))) return INSIDE;
        if (++starts === nextSave) {
          savedX = zx;
          savedY = zy;
          nextSave *= 2;
        }
        dx = zx;
        dy = zy;
        m = 0;
        points = main.points;
        last = main.last;
        levels = mainLevels;
      }
    }
    return INSIDE;
  };
}

/** A band of rows, by the exact way if the request has an exact place. */
export function renderBand(request: RenderRequest & { exact?: DeepRequest }): RenderedRows {
  const { exact, pixelSize, width, height, rowStart, rowEnd } = request;
  if (!exact) return renderRows(request);
  const value = deepPicture(exact, Math.hypot(width, height) * pixelSize, request.maxIterations);
  const values = new Float32Array(width * (rowEnd - rowStart));
  const [cos, sin] = turnOf(request.angle);
  let i = 0;
  for (let row = rowStart; row < rowEnd; row++) {
    const up = -(row + 0.5 - height / 2) * pixelSize;
    for (let col = 0; col < width; col++) {
      const right = (col + 0.5 - width / 2) * pixelSize;
      values[i++] = value(right * cos - up * sin, right * sin + up * cos);
    }
  }
  return { values, roots: new Uint8Array(values.length) };
}
