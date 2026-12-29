import { INSIDE } from "../tools/escape.ts";
import { shade } from "../tools/shapes.ts";
import type { FractalRule } from "../types.ts";

/**
 * A flake: a regular shape with `corners` corners, 1 from the centre, replaced by smaller copies that
 * stand in its corners and just touch. With 5 or 6 corners, one more fits exactly in the middle.
 */
export function flake(x: number, y: number, corners: number, maxLevels: number): number {
  const half = Math.PI / corners;
  const inner = Math.cos(half);
  let sum = 1;
  for (let k = 1; k <= Math.floor(corners / 4); k++) sum += Math.cos(2 * k * half);
  const size = 1 / (2 * sum);
  // The middle one of five stands on its head.
  const middle = corners === 6 ? 1 : corners === 5 ? -1 : 0;
  /** 0 at the centre and 1 on the sides. The first corner is at the top. */
  const reach = (u: number, v: number) => {
    const side = Math.atan2(v, u) - Math.PI / 2 - half;
    return (Math.hypot(u, v) * Math.cos(side - Math.round(side / (2 * half)) * 2 * half)) / inner;
  };
  const first = reach(x, y);
  if (first > 1) return shade(0, 1 / first);
  for (let n = 1; n <= maxLevels; n++) {
    const corner = Math.PI / 2 + Math.round((Math.atan2(y, x) - Math.PI / 2) / (2 * half)) * 2 * half;
    let u = (x - (1 - size) * Math.cos(corner)) / size;
    let v = (y - (1 - size) * Math.sin(corner)) / size;
    let near = reach(u, v);
    if (middle) {
      const inMiddle = reach((middle * x) / size, (middle * y) / size);
      if (inMiddle < near) {
        u = (middle * x) / size;
        v = (middle * y) / size;
        near = inMiddle;
      }
    }
    if (near > 1) return shade(n, 1 / near);
    x = u;
    y = v;
  }
  return INSIDE;
}

export const flakeRule: FractalRule = {
  value: (x, y, maxLevels, params) => flake(x, y, params.power, maxLevels),
};
