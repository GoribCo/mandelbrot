/**
 * Programs for graphics chips. src/lib/drawing/gpu.ts runs them. `value` in each rule stays the measure for what they draw.
 * No React, no DOM.
 */
import { ruleOf, type FractalKind, type FractalParams } from "./index.ts";
import type { RenderRequest } from "./render.ts";
import { HEAD, MAIN } from "./tools/glsl.ts";

/** Pixels must be at least this far apart for their size, or neighbours round to the same number. */
const FINEST = 1e-6;
/** Each letter of a Lyapunov sequence takes one bit. */
const MOST_LETTERS = 30;

/** The program for a fractal, or null if there is none. */
export function gpuProgram(kind: FractalKind, params: FractalParams): string | null {
  const { gpu } = ruleOf(kind);
  const formula = typeof gpu === "function" ? gpu(params) : gpu;
  return formula ? HEAD + formula + MAIN : null;
}

/** Whether a chip has enough digits for a picture. It may still turn out not to draw it well enough. */
export function suitsGpu({ kind, params, centerX, centerY, pixelSize, width, height, angle }: Omit<RenderRequest, "rowStart" | "rowEnd">): boolean {
  if (!ruleOf(kind).gpu || angle || params.sequence.length > MOST_LETTERS) return false;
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
