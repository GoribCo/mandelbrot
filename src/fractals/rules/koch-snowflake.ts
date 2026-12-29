import { INSIDE, LOG_3 } from "../tools/escape.ts";
import { HALF_ROOT_3 } from "../tools/shapes.ts";
import type { FractalRule } from "../types.ts";

const KOCH_LIMIT = 2;

/** Koch snowflake, from a triangle with corners 1 from the centre. The value grows by 1 each time the coast is 3 times nearer. */
export function koch(x: number, y: number, maxLevels: number): number {
  // Turn the point to the lower side of the triangle, then measure along and out from that side.
  const third = (2 * Math.PI) / 3;
  const angle = Math.round((Math.atan2(y, x) + Math.PI / 2) / third) * -third;
  const side = Math.sqrt(3);
  let u = Math.abs((x * Math.cos(angle) - y * Math.sin(angle)) / side);
  let v = -(x * Math.sin(angle) + y * Math.cos(angle) + 0.5) / side;
  for (let n = 0; n <= maxLevels; n++) {
    // u runs from 0 in the middle of a side of length 1 to 1/2 at its end.
    if (v <= 0) return INSIDE;
    const far = Math.hypot(u, v);
    if (far > KOCH_LIMIT) return Math.max(0, n + 1 - Math.log(far / KOCH_LIMIT) / LOG_3);
    // Fold the bump's slope onto the flat third beside it. The fold passes through their shared corner.
    const du = u - 1 / 6;
    const over = v * 0.5 - du * HALF_ROOT_3;
    let fu = du;
    let fv = v;
    if (over > 0) {
      fu += 2 * over * HALF_ROOT_3;
      fv -= over;
    }
    u = Math.abs(3 * (fu - 1 / 6));
    v = 3 * fv;
  }
  return INSIDE;
}

export const kochRule: FractalRule = {
  value: koch,
};
