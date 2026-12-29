import { shapeOfCopies } from "../tools/shapes.ts";
import type { FractalRule } from "../types.ts";

/** Barnsley's fern. Its fourth rule flattens the whole fern to a stem from (0, 0) to (0, 1.6). */
export const fern = shapeOfCopies(
  [[0.85, 0.04, -0.04, 0.85, 0, 1.6], [0.2, -0.26, 0.23, 0.22, 0, 1.6], [-0.15, 0.28, 0.26, 0.24, 0, 0.44]],
  [-2.2, 0, 2.7, 10], [0.308, 5.09],
  (x, y) => Math.hypot(x, y - Math.max(0, Math.min(1.6, y))),
);

export const fernRule: FractalRule = {
  value: fern,
};
