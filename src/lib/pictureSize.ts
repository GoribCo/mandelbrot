/** The sizes of saved pictures. No React, no DOM. */
import type { Size } from "./framing.ts";

/** Pixels on a side of a size that people enter. An A2 poster is 4961 × 7016. */
export const LEAST_SIDE = 300;
export const MOST_SIDE = 8000;
/** Phones allow a canvas about this many pixels. Larger pictures are written to the file strip by strip. */
export const CANVAS_PIXELS = 16_000_000;
/** The longest side for browsers that cannot write strips: a square of this fits a canvas. */
export const MOST_CANVAS_SIDE = 4000;

/** Longest side of a picture in the chart's own shape. */
const LONGEST = 2400;

const SCREENS = {
  phone: { width: 1440, height: 3120 },
  desktop: { width: 3840, height: 2160 },
  square: { width: 2160, height: 2160 },
};
/** Upright, at 300 dots an inch. They lie down for a chart that is wider than high. */
const PAPER = {
  a3: { width: 3508, height: 4961 },
  a2: { width: 4961, height: 7016 },
};

export type FixedSizeId = "view" | keyof typeof SCREENS | keyof typeof PAPER;

export const isSideways = ({ width, height }: Size) => width > height;

export function lay({ width, height }: Size, sideways: boolean): Size {
  const [short, long] = width < height ? [width, height] : [height, width];
  return sideways ? { width: long, height: short } : { width: short, height: long };
}

/** Too large for a canvas. */
export const isLarge = ({ width, height }: Size) => width * height > CANVAS_PIXELS;

/** The size as it is before anybody turns it. */
export function usualSize(id: FixedSizeId, shown: Size): Size {
  if (id in PAPER) return lay(PAPER[id as keyof typeof PAPER], isSideways(shown));
  if (id in SCREENS) return SCREENS[id as keyof typeof SCREENS];
  const scale = LONGEST / Math.max(shown.width, shown.height);
  return { width: Math.round(shown.width * scale), height: Math.round(shown.height * scale) };
}

/** What was entered as a number of pixels, or null if it is none or outside the limits. */
export function readSide(entered: string, most = MOST_SIDE): number | null {
  const side = /^\s*\d+\s*$/.test(entered) ? Number(entered) : NaN;
  return side >= LEAST_SIDE && side <= most ? side : null;
}

/** The nearest number of pixels that is allowed, or `usual` if no number was entered. */
export function nearestSide(entered: string, usual: number, most = MOST_SIDE): number {
  const side = entered.trim() ? Math.round(Number(entered)) : NaN;
  return Math.min(most, Math.max(LEAST_SIDE, Number.isNaN(side) ? usual : side));
}
