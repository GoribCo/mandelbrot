/** Plants grown from one rule, repeated. No React, no DOM. */
import { boundsOf, findDress, readNumber, type Bounds } from "./designs.ts";

/** A tree splits at the end of every branch. A fern has a stem with leaves on both sides, and each leaf is a small fern. */
export type PlantKind = "tree" | "fern";

export interface PlantDesign {
  kind: PlantKind;
  /** At every fork of a tree, or pairs of leaves along the stem of a fern. */
  branches: number;
  /** Degrees between neighbouring branches of a tree, or between a leaf and its stem. */
  angle: number;
  /** Size of each new piece, in per cent of the one before. */
  size: number;
  /** Degrees by which it leans to one side. */
  bend: number;
  /** How uneven it is, from 0 to 100. */
  wild: number;
  steps: number;
  /** Picks one of the many uneven plants. */
  seed: number;
  colours: string;
}

type Range = readonly [min: number, max: number];
export const RANGES: Record<PlantKind, Record<"branches" | "angle" | "size" | "bend", Range>> = {
  tree: { branches: [2, 5], angle: [5, 90], size: [40, 85], bend: [-30, 30] },
  fern: { branches: [3, 16], angle: [15, 90], size: [70, 96], bend: [-90, 90] },
};
export const MAX_SEED = 9999;
const MAX_PIECES = 25_000;

export const PLANTS = {
  tree: { kind: "tree", branches: 2, angle: 46, size: 76, bend: 0, wild: 35, steps: 10, seed: 3 },
  fern: { kind: "fern", branches: 13, angle: 58, size: 86, bend: 28, wild: 0, steps: 3, seed: 1 },
  bush: { kind: "tree", branches: 3, angle: 32, size: 70, bend: 0, wild: 55, steps: 7, seed: 8 },
  flower: { kind: "tree", branches: 5, angle: 24, size: 52, bend: 0, wild: 0, steps: 5, seed: 1 },
  pine: { kind: "fern", branches: 14, angle: 76, size: 88, bend: 0, wild: 12, steps: 3, seed: 2 },
  windy: { kind: "tree", branches: 2, angle: 38, size: 78, bend: 12, wild: 30, steps: 10, seed: 12 },
} as const satisfies Record<string, Omit<PlantDesign, "colours">>;
export type PlantId = keyof typeof PLANTS;

/** Pieces of a plant with this many steps. */
function countPieces(kind: PlantKind, branches: number, steps: number): number {
  let count = kind === "tree" ? 1 : 0;
  for (let step = 0; step < steps; step++) count = kind === "tree" ? 1 + branches * count : branches * (1 + 2 * count);
  return count;
}

export function maxPlantSteps({ kind, branches }: Pick<PlantDesign, "kind" | "branches">): number {
  let steps = 1;
  while (steps < 12 && countPieces(kind, branches, steps + 1) <= MAX_PIECES) steps++;
  return steps;
}

/** A straight piece of a plant. */
export interface Piece {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  /** 0 for the stem, and one more for each step after it. */
  level: number;
  /** When it starts and stops growing, from 0 to 1. */
  from: number;
  to: number;
}

/** The same numbers for the same seed (mulberry32). */
function randomFrom(seed: number): () => number {
  let state = (seed * 0x9e3779b1) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

const RADIANS = Math.PI / 180;
/** The lowest leaf of a fern, next to its stem. */
const LEAF = 0.45;

/** All pieces, with y going down as on a screen. The plant stands at 0, 0. */
export function growPlant({ kind, branches, angle, size, bend, wild, steps, seed }: Omit<PlantDesign, "colours">): Piece[] {
  const pieces: Piece[] = [];
  const random = randomFrom(seed);
  /** From 1 − reach to 1 + reach for the wildest plants. */
  const uneven = (reach: number) => 1 + (random() * 2 - 1) * reach * (wild / 100);
  const ratio = size / 100;
  const add = (x: number, y: number, heading: number, length: number, level: number, from: number, to: number): [number, number] => {
    const [x2, y2] = [x + Math.sin(heading * RADIANS) * length, y - Math.cos(heading * RADIANS) * length];
    pieces.push({ x1: x, y1: y, x2, y2, level, from, to });
    return [x2, y2];
  };

  function tree(x: number, y: number, heading: number, length: number, level: number): void {
    const [endX, endY] = add(x, y, heading, length, level, level / (steps + 1), (level + 1) / (steps + 1));
    if (level === steps) return;
    for (let i = 0; i < branches; i++) {
      const turn = (i - (branches - 1) / 2) * angle;
      tree(endX, endY, heading + turn * uneven(0.6) + (random() - 0.5) * wild * 0.2 + bend, length * ratio * uneven(0.4), level + 1);
    }
  }

  function fern(x: number, y: number, heading: number, length: number, level: number, turn: number, from: number, to: number): void {
    let part = (length * (1 - ratio)) / (1 - ratio ** branches);
    let left = length;
    for (let i = 0; i < branches; i++) {
      const [start, end] = [from + ((to - from) * i) / branches, from + ((to - from) * (i + 1)) / branches];
      [x, y] = add(x, y, heading, part, level, start, end);
      left -= part;
      part *= ratio;
      heading += (turn / branches) * uneven(0.8);
      if (level + 1 >= steps) continue;
      const leaf = Math.max(left, part) * LEAF;
      // Leaves curl towards the tip. They start small near it, and grow for as long as the plant does.
      const until = Math.min(1, end + (to - from) * 0.6);
      for (const side of [-1, 1]) fern(x, y, heading + side * angle * uneven(0.3), leaf * uneven(0.35), level + 1, -side * 20, end, Math.max(until, end));
    }
  }

  if (kind === "tree") tree(0, 0, 0, 1, 0);
  else fern(0, 0, -bend / 3, 1, 0, bend, 0, 1);
  return pieces;
}

export function plantBounds(pieces: readonly Piece[]): Bounds {
  return boundsOf(pieces.flatMap(({ x1, y1, x2, y2 }) => [x1, y1, x2, y2]));
}

/** How thick the pieces of a level are, next to the first piece of a tree or the whole of a fern. */
export function plantWidth({ kind, size }: Pick<PlantDesign, "kind" | "size">, level: number): number {
  return kind === "tree" ? 0.085 * (size / 100) ** (1.45 * level) : 0.012 * 0.55 ** level;
}

const KEYS = { branches: "b", angle: "a", size: "s", bend: "d", wild: "w", steps: "n", seed: "r" } as const;

export function writePlant(design: PlantDesign): string {
  const query = new URLSearchParams({ k: design.kind });
  for (const [name, key] of Object.entries(KEYS)) query.set(key, String(design[name as keyof typeof KEYS]));
  query.set("c", design.colours);
  return query.toString();
}

/** Makes every setting fit its kind of plant. */
export function fitPlant(design: PlantDesign): PlantDesign {
  const { branches, angle, size, bend } = RANGES[design.kind];
  const within = (value: number, [min, max]: Range) => Math.min(max, Math.max(min, value));
  const next = { ...design, branches: within(design.branches, branches), angle: within(design.angle, angle), size: within(design.size, size), bend: within(design.bend, bend) };
  return { ...next, steps: within(design.steps, [1, maxPlantSteps(next)]) };
}

/** Reads a plant from an address. Anything missing or invalid gets its default. */
export function readPlant(query: { get(name: string): string | null }): PlantDesign {
  const kind = query.get("k") === "fern" ? "fern" : "tree";
  const start = PLANTS[kind];
  const number = (name: keyof typeof KEYS, min: number, max: number) => readNumber(query, KEYS[name], start[name], min, max);
  const ranges = RANGES[kind];
  return fitPlant({
    kind,
    branches: number("branches", ...ranges.branches), angle: number("angle", ...ranges.angle),
    size: number("size", ...ranges.size), bend: number("bend", ...ranges.bend),
    wild: number("wild", 0, 100), steps: number("steps", 1, 12), seed: number("seed", 1, MAX_SEED),
    colours: findDress(query.get("c")).id,
  });
}
