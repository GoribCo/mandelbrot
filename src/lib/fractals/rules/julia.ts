import { escaping } from "../tools/glsl.ts";
import { add, constantOf, escaped, square } from "../tools/points.ts";
import type { FractalRule } from "../types.ts";
import { quadratic } from "./mandelbrot.ts";

export const juliaRule: FractalRule = {
  // z -> z² + c, like the Mandelbrot set, but from the point itself.
  value: (x, y, maxIterations, { juliaRe, juliaIm }) => quadratic(x, y, juliaRe, juliaIm, maxIterations),
  gpu: escaping("z = square(z) + uConstant;", { start: "vec2 z = p;" }),
  path: (point, params) => ({ start: point, gone: escaped, step: (z) => add(square(z), constantOf(params)) }),
};
