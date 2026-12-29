/** Arithmetic with complex numbers as pairs, for the paths of single points. The charts use plain numbers, which is much faster. */
import type { FractalParams } from "../types.ts";

export type Point = readonly [x: number, y: number];

export const ZERO: Point = [0, 0];
export const ONE: Point = [1, 0];
/** The constant of a fractal that has one for the whole picture. */
export const constantOf = ({ juliaRe, juliaIm }: FractalParams): Point => [juliaRe, juliaIm];

export const add = ([a, b]: Point, [c, d]: Point): Point => [a + c, b + d];
export const times = ([a, b]: Point, [c, d]: Point): Point => [a * c - b * d, a * d + b * c];
export const scale = ([a, b]: Point, by: number): Point => [a * by, b * by];
export const divide = ([a, b]: Point, [c, d]: Point): Point => {
  const m = c * c + d * d;
  return [(a * c + b * d) / m, (b * c - a * d) / m];
};
export const power = (z: Point, n: number): Point => {
  let result = z;
  for (let k = 1; k < n; k++) result = times(result, z);
  return result;
};
export const square = (z: Point) => times(z, z);

export const beyond = (limit: number) => ([x, y]: Point) => !(x * x + y * y <= limit * limit);
/** Past the usual distance, from which a point never comes back. */
export const escaped = beyond(256);
