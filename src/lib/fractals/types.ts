/** What a fractal of the site is made of. One file in rules/ for each. No React, no DOM. */
import type { Point } from "./tools/points.ts";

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
  /** What "own" repeats, as it was typed, or a fractal with a `rule:` in its data.yaml. */
  rule: string;
  /** For those: c is the constant above for the whole picture, as in a Julia set. Otherwise it is the point, as in the Mandelbrot set. */
  fixed: boolean;
}

/** How a fractal takes one point from step to step, for showing its path. */
export interface PointRule {
  start: Point;
  step(z: Point): Point;
  /** Gone for good, like in the chart. */
  gone(z: Point): boolean;
  /** Where a value belongs on the chart, if the chart is turned. */
  show?(z: Point): Point;
}

export interface FractalRule {
  /**
   * The value of the point (x, y), from which its colour comes: about how many steps it takes to escape or settle,
   * without jumps from point to point. INSIDE for one that never does. This is the measure for `gpu` and `path`.
   * `zoom` is for fractals without an escape, whose colours would fade with depth.
   */
  value(x: number, y: number, maxIterations: number, params: FractalParams, zoom: number): number;
  /** For fractals that colour each point by the root it ends on. Counts them anticlockwise from 0. */
  valueAndRoot?(x: number, y: number, maxIterations: number, params: FractalParams): { value: number; root: number };
  /**
   * The same in the language of graphics chips: a function `float value(vec2 p)`. See tools/glsl.ts.
   * Without it, workers draw the fractal, which looks the same but takes longer.
   */
  gpu?: string | ((params: FractalParams) => string);
  /** Without it, the explorer does not offer to follow a point. */
  path?(point: Point, params: FractalParams): PointRule;
}
