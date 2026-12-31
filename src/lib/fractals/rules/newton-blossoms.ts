import { INSIDE } from "../tools/escape.ts";
import { add, beyond, divide, power, scale, type Point } from "../tools/points.ts";
import type { FractalRule } from "../types.ts";
import type { NewtonResult } from "./newton.ts";

const EPSILON = 1e-4;
const LOG_EPSILON = Math.log(EPSILON);
const EIGHTH = Math.PI / 4;

/**
 * Newton's method on z^8 + 15 z^4 - 16 = (z^4 - 1)(z^4 + 16). Its eight roots stand an eighth of a turn apart,
 * by turns at 1 and at 2 from zero.
 */
export function newtonBlossoms(zx: number, zy: number, maxIterations: number): NewtonResult {
  for (let n = 0; n <= maxIterations; n++) {
    const root = (Math.round(Math.atan2(zy, zx) / EIGHTH) + 8) % 8;
    const far = root % 2 ? 2 : 1;
    const distance = Math.hypot(zx - far * Math.cos(root * EIGHTH), zy - far * Math.sin(root * EIGHTH));
    if (distance < EPSILON) {
      const ratio = Math.log(Math.max(distance, 1e-16)) / LOG_EPSILON;
      return { value: Math.max(0, n + 1 - Math.log2(ratio)), root };
    }
    // With w = z^4: z - (w² + 15w - 16) / (4 z³ (2w + 15)), and z³ = w / z.
    const sx = zx * zx - zy * zy;
    const sy = 2 * zx * zy;
    const wx = sx * sx - sy * sy;
    const wy = 2 * sx * sy;
    const topX = wx * wx - wy * wy + 15 * wx - 16;
    const topY = 2 * wx * wy + 15 * wy;
    const lowX = 4 * (2 * (wx * wx - wy * wy) + 15 * wx);
    const lowY = 4 * (4 * wx * wy + 15 * wy);
    const m = lowX * lowX + lowY * lowY;
    if (m === 0 || !Number.isFinite(m)) return { value: INSIDE, root: 0 };
    const qx = (topX * lowX + topY * lowY) / m;
    const qy = (topY * lowX - topX * lowY) / m;
    const x = zx - (zx * qx - zy * qy);
    zy -= zx * qy + zy * qx;
    zx = x;
  }
  return { value: INSIDE, root: 0 };
}

const step = (z: Point): Point => {
  const w = power(z, 4);
  const top = add(add(power(w, 2), scale(w, 15)), [-16, 0]);
  return add(z, scale(divide(top, add(scale(power(z, 7), 8), scale(power(z, 3), 60))), -1));
};

export const newtonBlossomsRule: FractalRule = {
  value: (x, y, maxIterations) => newtonBlossoms(x, y, maxIterations).value,
  valueAndRoot: newtonBlossoms,
  path: (point) => ({ start: point, gone: beyond(1e12), step }),
};
