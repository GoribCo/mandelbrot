import { INSIDE } from "../tools/escape.ts";
import { shade } from "../tools/shapes.ts";
import type { FractalRule } from "../types.ts";

/**
 * A gasket: a ring of equal circles inside a circle of radius 1, one more in the middle,
 * and ever smaller ones in the gaps. Each gap has three sides, and one circle crosses all
 * three at right angles. Turning the gap inside out through that circle lands on the rest
 * of the picture, so the number of turns needed to land in a first circle is the depth.
 */
export function gasket(x: number, y: number, count: number, maxLevels: number): number {
  const half = Math.PI / count;
  const ring = Math.sin(half) / (1 + Math.sin(half));
  const middle = 1 - 2 * ring;
  const outerCentre = 1 / Math.cos(half);
  const outerSquared = Math.tan(half) ** 2;
  for (let n = 0; n <= maxLevels; n++) {
    const size = Math.hypot(x, y);
    if (size >= 1) return shade(n, 1 / size);
    if (size <= middle) return shade(n, size / middle);
    // The first circle stands at the top.
    const turn = (Math.atan2(y, x) - Math.PI / 2) / (2 * half);
    const circle = Math.PI / 2 + Math.round(turn) * 2 * half;
    const away = Math.hypot(x - (1 - ring) * Math.cos(circle), y - (1 - ring) * Math.sin(circle));
    if (away <= ring) return shade(n, away / ring);
    const gap = Math.PI / 2 + (Math.floor(turn) + 0.5) * 2 * half;
    let scale = 1;
    let dx = x - outerCentre * Math.cos(gap);
    let dy = y - outerCentre * Math.sin(gap);
    if (dx * dx + dy * dy > outerSquared) {
      scale = middle;
      dx = x - middle * outerCentre * Math.cos(gap);
      dy = y - middle * outerCentre * Math.sin(gap);
    }
    const factor = (outerSquared * scale * scale) / (dx * dx + dy * dy);
    x = scale * outerCentre * Math.cos(gap) + dx * factor;
    y = scale * outerCentre * Math.sin(gap) + dy * factor;
  }
  return INSIDE;
}

export const gasketRule: FractalRule = {
  value: (x, y, maxLevels, params) => gasket(x, y, params.power, maxLevels),
};
