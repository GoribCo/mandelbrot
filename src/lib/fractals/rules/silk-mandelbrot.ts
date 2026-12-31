import { INSIDE } from "../tools/escape.ts";
import { ZERO, add, escaped, square } from "../tools/points.ts";
import type { FractalRule } from "../types.ts";

/** Waves of colour in one turn about zero. */
const WAVES = 5;
/** How much each step counts next to the one after it. Without this, the steps that deep views share would drown the rest. */
const FADE = 0.92;
/** |z|² past which a point has escaped. Far out, so that the angle there hardly depends on c. */
const LIMIT_SQUARED = 1e8;
/** Square root of the largest value. */
const DEPTH = 9;

/**
 * The Mandelbrot set, coloured by the direction of z instead of the number of steps: a weighted average over the orbit of
 * a wave in the angle of z. The last step joins in little by little, so that no bands show.
 */
export function silkMandelbrot(cx: number, cy: number, maxIterations: number): number {
  // The main cardioid and the disc to its left never escape.
  const q = (cx - 0.25) * (cx - 0.25) + cy * cy;
  if (q * (q + (cx - 0.25)) <= 0.25 * cy * cy) return INSIDE;
  if ((cx + 1) * (cx + 1) + cy * cy <= 0.0625) return INSIDE;
  let zx = 0;
  let zy = 0;
  let sum = 0;
  let total = 0;
  for (let n = 0; n < maxIterations; n++) {
    const x = zx * zx - zy * zy + cx;
    zy = 2 * zx * zy + cy;
    zx = x;
    const before = total ? sum / total : 0;
    sum = sum * FADE + 0.5 + 0.5 * Math.sin(WAVES * Math.atan2(zy, zx));
    total = total * FADE + 1;
    const size = zx * zx + zy * zy;
    if (size > LIMIT_SQUARED) {
      const part = Math.min(1, Math.max(0, 1 - Math.log2(Math.log(size) / Math.log(LIMIT_SQUARED))));
      return (DEPTH * (before + (sum / total - before) * part)) ** 2;
    }
  }
  return INSIDE;
}

export const silkMandelbrotRule: FractalRule = {
  value: silkMandelbrot,
  gpu: `
float value(vec2 p) {
  vec2 z = vec2(0.0);
  float sum = 0.0;
  float total = 0.0;
  for (int n = 0; n < uLimit; n++) {
    z = square(z) + p;
    float before = total > 0.0 ? sum / total : 0.0;
    float angle = z == vec2(0.0) ? 0.0 : atan(z.y, z.x);
    sum = sum * ${FADE} + 0.5 + 0.5 * sin(${WAVES}.0 * angle);
    total = total * ${FADE} + 1.0;
    float size = dot(z, z);
    if (size > ${LIMIT_SQUARED}.0) {
      float part = clamp(1.0 - log2(log(size) / log(${LIMIT_SQUARED}.0)), 0.0, 1.0);
      float depth = ${DEPTH}.0 * mix(before, sum / total, part);
      return depth * depth;
    }
  }
  return INSIDE;
}`,
  path: (c) => ({ start: ZERO, gone: escaped, step: (z) => add(square(z), c) }),
};
