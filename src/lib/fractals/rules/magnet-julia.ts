import { add, constantOf, divide, escaped, scale, square } from "../tools/points.ts";
import type { FractalRule } from "../types.ts";
import { magnet, magnetGpu } from "./magnet.ts";

/** The Julia sets of Magnet, type 1: the same rule with one c for the whole picture, starting from z. */
export const magnetJulia = (zx: number, zy: number, cx: number, cy: number, maxIterations: number) => magnet(cx, cy, maxIterations, zx, zy);

export const magnetJuliaRule: FractalRule = {
  value: (x, y, maxIterations, { juliaRe, juliaIm }) => magnetJulia(x, y, juliaRe, juliaIm, maxIterations),
  gpu: magnetGpu("2.0 * z + uConstant", "square(z)", "2.0", "p - vec2(1.0, 0.0)"),
  path: (point, params) => {
    const [cx, cy] = constantOf(params);
    return { start: point, gone: escaped, step: (z) => square(divide(add(square(z), [cx - 1, cy]), add(scale(z, 2), [cx - 2, cy]))) };
  },
};
