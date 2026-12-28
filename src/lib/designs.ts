/** What the pages for making a fractal share. No React, no DOM. */

export type Point = readonly [x: number, y: number];

export interface Bounds {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Points given one after another as x, y, x, y. */
export function boundsOf(points: readonly number[], start: Bounds = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity }): Bounds {
  let { left, top, right, bottom } = start;
  for (let i = 0; i < points.length; i += 2) {
    left = Math.min(left, points[i]);
    right = Math.max(right, points[i]);
    top = Math.min(top, points[i + 1]);
    bottom = Math.max(bottom, points[i + 1]);
  }
  return { left, top, right, bottom };
}

/** Puts a drawing in the middle of a picture, with some air around it. */
export function fitInto({ left, top, right, bottom }: Bounds, width: number, height: number): { scale: number; x: number; y: number } {
  const scale = Math.min((width * 0.88) / Math.max(1e-6, right - left), (height * 0.88) / Math.max(1e-6, bottom - top));
  return { scale, x: width / 2 - ((left + right) / 2) * scale, y: height / 2 - ((top + bottom) / 2) * scale };
}

/** Colours for what people make, under the names of the chart colours. */
export interface Dress {
  id: string;
  ground: string;
  /** The inside of a snowflake, and its edge. */
  fill: string;
  edge: string;
  /** A plant goes from the first to the second, from the stem to the tips. */
  stem: string;
  tip: string;
}

export const DRESSES: readonly Dress[] = [
  { id: "chart", ground: "#dff0f1", fill: "#f2d68a", edge: "#1d5a73", stem: "#6b4a2f", tip: "#3f8f4f" },
  { id: "night", ground: "#0d1b33", fill: "#2a5f8c", edge: "#d7ead9", stem: "#5f86a8", tip: "#d7ead9" },
  { id: "ember", ground: "#1f0a1c", fill: "#ab2b2a", edge: "#fcd27a", stem: "#ab2b2a", tip: "#fcd27a" },
  { id: "spectrum", ground: "#171340", fill: "#2387c4", edge: "#d6df5e", stem: "#d8466a", tip: "#d6df5e" },
  { id: "twilight", ground: "#2f1436", fill: "#6276ba", edge: "#e2d9e2", stem: "#b55d53", tip: "#e2d9e2" },
  { id: "graphite", ground: "#ffffff", fill: "#d4d4d4", edge: "#1c1c1c", stem: "#1c1c1c", tip: "#8c8c8c" },
];

export const findDress = (id: string | null) => DRESSES.find((dress) => dress.id === id) ?? DRESSES[0];

/** The colour `part` of the way from one to the other. */
export function mix(from: string, to: string, part: number): string {
  const channel = (hex: string, i: number) => parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16);
  return `#${[0, 1, 2].map((i) => Math.round(channel(from, i) + (channel(to, i) - channel(from, i)) * part).toString(16).padStart(2, "0")).join("")}`;
}

type Query = { get(name: string): string | null };

/** A whole number from an address, or the fallback. */
export function readNumber(query: Query, name: string, fallback: number, min: number, max: number): number {
  const text = query.get(name)?.trim();
  const value = text ? Number(text) : NaN;
  return Number.isFinite(value) ? Math.round(Math.min(max, Math.max(min, value))) : fallback;
}
