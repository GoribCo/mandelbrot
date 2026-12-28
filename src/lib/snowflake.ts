/** Snowflakes grown from a line that somebody draws. No React, no DOM. */
import { boundsOf, findDress, readNumber, type Bounds, type Point } from "./designs.ts";

export const BASES = { line: 1, triangle: 3, square: 4, hexagon: 6 } as const;
export type Base = keyof typeof BASES;

export interface SnowflakeDesign {
  base: Base;
  /** The corners of the line between its two ends, which are at 0 and 1. Up is outwards. */
  line: readonly Point[];
  inwards: boolean;
  steps: number;
  colours: string;
}

/** Lines to start from. */
export const LINES = {
  koch: [[0.333, 0], [0.5, 0.289], [0.667, 0]],
  spikes: [[0.46, 0], [0.5, 0.457], [0.54, 0]],
  blocks: [[0.333, 0], [0.333, 0.333], [0.667, 0.333], [0.667, 0]],
  waves: [[0.25, 0], [0.25, 0.25], [0.5, 0.25], [0.5, -0.25], [0.75, -0.25], [0.75, 0]],
  curls: [[0.5, 0.5]],
} as const satisfies Record<string, readonly Point[]>;
export type LineId = keyof typeof LINES;

export const MAX_CORNERS = 7;
/** How far a corner may be from the straight way. */
export const LINE_HEIGHT = 0.5;
const MAX_SIDES = 30_000;
const MOST_STEPS = 12;

export const START: SnowflakeDesign = { base: "triangle", line: LINES.koch, inwards: false, steps: 4, colours: "chart" };

/** More steps than this give more sides than anybody can see. */
export function maxSteps({ base, line }: Pick<SnowflakeDesign, "base" | "line">): number {
  return Math.min(MOST_STEPS, Math.floor(Math.log(MAX_SIDES / BASES[base]) / Math.log(line.length + 1) + 1e-9));
}

/** Corners of the first shape, clockwise, so that its outside is on the left. Up is up. */
function firstShape(base: Base): number[] {
  if (base === "line") return [-1, 0, 1, 0];
  const count = BASES[base];
  // A flat side at the bottom.
  const start = Math.PI / 2 + (count % 2 ? 0 : Math.PI / count);
  const corners = Array.from({ length: count + 1 }, (_, i) => start - (i * 2 * Math.PI) / count);
  return corners.flatMap((angle) => [Math.cos(angle), Math.sin(angle)]);
}

/** Puts a copy of the line in place of every side. */
function replaceSides(points: readonly number[], line: readonly Point[]): number[] {
  const next: number[] = [];
  for (let i = 0; i + 3 < points.length; i += 2) {
    const [x, y] = [points[i], points[i + 1]];
    const [dx, dy] = [points[i + 2] - x, points[i + 3] - y];
    next.push(x, y);
    for (const [along, out] of line) next.push(x + along * dx - out * dy, y + along * dy + out * dx);
  }
  next.push(points[points.length - 2], points[points.length - 1]);
  return next;
}

/**
 * The corners after a number of steps, as x, y, x, y, with y going down as on a screen. Between
 * two whole numbers, the last copies are still rising out of the sides.
 */
export function growSnowflake({ base, line, inwards }: Pick<SnowflakeDesign, "base" | "line" | "inwards">, steps: number): number[] {
  const side = line.map(([along, out]): Point => [along, inwards ? -out : out]);
  let points = firstShape(base);
  for (let step = 0; step < Math.floor(steps); step++) points = replaceSides(points, side);
  const part = steps - Math.floor(steps);
  if (part > 0) {
    points = replaceSides(points, side.map(([along, out], i) => {
      const flat = (i + 1) / (side.length + 1);
      return [flat + (along - flat) * part, out * part];
    }));
  }
  for (let i = 1; i < points.length; i += 2) points[i] = -points[i] || 0;
  return points;
}

/** Room for the shape at every step, so that it stays in place while it grows. */
export function snowflakeBounds(design: SnowflakeDesign): Bounds {
  let bounds = boundsOf([]);
  for (let step = 0; step <= maxSteps(design); step++) bounds = boundsOf(growSnowflake(design, step), bounds);
  return bounds;
}

const thousandths = (value: number) => Math.round(value * 1000) / 1000 || 0;
const between = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function placeCorner([x, y]: Point): Point {
  return [thousandths(between(x, 0, 1)), thousandths(between(y, -LINE_HEIGHT, LINE_HEIGHT))];
}

function distanceTo([x, y]: Point, [ax, ay]: Point, [bx, by]: Point): number {
  const [dx, dy] = [bx - ax, by - ay];
  const length = dx * dx + dy * dy;
  const t = length ? between(((x - ax) * dx + (y - ay) * dy) / length, 0, 1) : 0;
  return Math.hypot(x - ax - t * dx, y - ay - t * dy);
}

/** Leaves out the points that a line can do without (Douglas and Peucker). */
function simplify(points: readonly Point[], slack: number): Point[] {
  const [first, last] = [points[0], points[points.length - 1]];
  let worst = 0;
  let at = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const distance = distanceTo(points[i], first, last);
    if (distance > worst) [worst, at] = [distance, i];
  }
  if (worst <= slack) return [first, last];
  return [...simplify(points.slice(0, at + 1), slack).slice(0, -1), ...simplify(points.slice(at), slack)];
}

/** The corners of a line drawn by hand, or null if it is as good as straight. */
export function lineFromStroke(stroke: readonly Point[]): Point[] | null {
  if (stroke.length < 3) return null;
  const forwards = stroke[0][0] <= stroke[stroke.length - 1][0] ? stroke : [...stroke].reverse();
  // Few people hit the ends exactly.
  const ends: Point[] = [[0, 0], [1, 0]];
  const inner = forwards.filter((point) => ends.every((end) => Math.hypot(point[0] - end[0], point[1] - end[1]) > 0.08));
  const whole = [ends[0], ...inner, ends[1]];
  let slack = 0.025;
  let line = simplify(whole, slack);
  while (line.length > MAX_CORNERS + 2) {
    const next = simplify(whole, (slack *= 1.1));
    // In a regular scribble all corners matter equally and would go at once, so keep some of them.
    line = next.length > 2 ? next : Array.from({ length: MAX_CORNERS + 2 }, (_, i) => line[Math.round((i * (line.length - 1)) / (MAX_CORNERS + 1))]);
  }
  return line.length > 2 ? line.slice(1, -1).map(placeCorner) : null;
}

/** One more corner, in the middle of the longest part. */
export function addCorner(line: readonly Point[]): Point[] {
  const all: Point[] = [[0, 0], ...line, [1, 0]];
  const length = (i: number) => Math.hypot(all[i + 1][0] - all[i][0], all[i + 1][1] - all[i][1]);
  let longest = 0;
  for (let i = 1; i < all.length - 1; i++) if (length(i) > length(longest) + 1e-6) longest = i;
  const [a, b] = [all[longest], all[longest + 1]];
  return [...all.slice(1, longest + 1), placeCorner([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]), ...all.slice(longest + 1, -1)];
}

export function writeSnowflake({ base, line, inwards, steps, colours }: SnowflakeDesign): string {
  const query = new URLSearchParams({ b: base, l: line.flat().map((value) => Math.round(value * 1000)).join("_"), n: String(steps), c: colours });
  if (inwards) query.set("i", "1");
  return query.toString();
}

/** Reads a snowflake from an address. Anything missing or invalid gets its default. */
export function readSnowflake(query: { get(name: string): string | null }): SnowflakeDesign {
  const base = Object.keys(BASES).find((name) => name === query.get("b")) as Base | undefined ?? START.base;
  const numbers = (query.get("l") ?? "").split("_").map((text) => (/^-?\d{1,4}$/.test(text) ? Number(text) / 1000 : NaN));
  const valid = numbers.length % 2 === 0 && numbers.length <= 2 * MAX_CORNERS && !numbers.some(Number.isNaN);
  const line = valid ? Array.from({ length: numbers.length / 2 }, (_, i) => placeCorner([numbers[2 * i], numbers[2 * i + 1]])) : START.line;
  return {
    base, line, inwards: query.get("i") === "1",
    steps: readNumber(query, "n", Math.min(START.steps, maxSteps({ base, line })), 0, maxSteps({ base, line })),
    colours: findDress(query.get("c")).id,
  };
}
