import { shapeOfCopies } from "../tools/shapes.ts";
import type { FractalRule } from "../types.ts";

/** Heighway's dragon, from 0 to 1. */
export const dragon = shapeOfCopies([[0.5, -0.5, 0.5, 0.5, 0, 0], [-0.5, -0.5, 0.5, -0.5, 1, 0]], [-1 / 3, -1 / 3, 7 / 6, 1], [0.6, 0.2]);

export const dragonRule: FractalRule = {
  value: dragon,
};
