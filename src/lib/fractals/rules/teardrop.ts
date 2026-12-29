import { ONE, ZERO, add, divide, escaped, square, type Point } from "../tools/points.ts";
import type { FractalRule } from "../types.ts";
import { MANDELBROT_GPU, mandelbrot } from "./mandelbrot.ts";

/** The Mandelbrot set turned inside out: each pixel stands for c = 1 / pixel. */
export function teardrop(x: number, y: number, maxIterations: number): number {
  const m = x * x + y * y;
  return m === 0 ? 0 : mandelbrot(x / m, -y / m, maxIterations);
}

export const teardropRule: FractalRule = {
  value: teardrop,
  gpu: `${MANDELBROT_GPU} float value(vec2 p) { return p == vec2(0.0) ? 0.0 : mandelbrot(inverse_(p)); }`,
  path(point) {
    const c: Point = point[0] === 0 && point[1] === 0 ? [Infinity, 0] : divide(ONE, point);
    return { start: ZERO, gone: escaped, step: (z) => add(square(z), c) };
  },
};
