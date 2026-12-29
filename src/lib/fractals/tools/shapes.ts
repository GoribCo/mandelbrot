/** What the rules of shapes built in levels share. */
import { INSIDE, LOG_3 } from "./escape.ts";

export const HALF_ROOT_3 = Math.sqrt(3) / 2;

/** Contour lines between the middle of a circle or a hole and its edge. */
const RINGS = 3;

/** The value inside a circle or a hole: `depth` levels down, and `part` of the way from its middle to its edge. */
export function shade(depth: number, part: number): number {
  return RINGS * (depth + 0.98 * part);
}

/** Pieces to try for one point of a shape made of copies. Only points in the thick of its edge come near it. */
const MOST_PIECES = 4000;

/** A piece that could bring the shape only this little nearer is left out. */
const CLOSE_ENOUGH = 0.99;

/** Where a copy of the whole shape lands: (x, y) goes to (a x + b y + e, c x + d y + f). */
type Copy = readonly [a: number, b: number, c: number, d: number, e: number, f: number];

/**
 * A shape made of smaller copies of itself, inside a box from (left, bottom) to (right, top)
 * and with (pointX, pointY) as one of its points. Finds how near
 * the shape is by following the point back into each copy, and leaves out copies too far away to matter.
 * The value grows by 1.5 each time the shape is 3 times nearer. `extra` is the distance to a part that is not a copy.
 */
export function shapeOfCopies(copies: readonly Copy[], [left, bottom, right, top]: readonly [number, number, number, number], [pointX, pointY]: readonly [number, number], extra?: (x: number, y: number) => number) {
  const back = copies.map(([a, b, c, d, e, f]) => {
    const area = a * d - b * c;
    return { a: d / area, b: -b / area, c: -c / area, d: a / area, e, f, size: Math.sqrt(Math.abs(area)) };
  });
  const [centreX, centreY] = [(left + right) / 2, (bottom + top) / 2];
  const [halfWidth, halfHeight] = [(right - left) / 2, (top - bottom) / 2];
  const radius = Math.max(halfWidth, halfHeight);
  /** From a point to the box. Negative inside it. */
  const toBox = (x: number, y: number) => {
    const across = Math.abs(x - centreX) - halfWidth;
    const up = Math.abs(y - centreY) - halfHeight;
    return across > 0 && up > 0 ? Math.sqrt(across * across + up * up) : Math.max(across, up);
  };
  // Pieces still to try: x, y, size and the least distance they can have.
  const stack = new Float64Array(4 * copies.length * 200);
  let lastX = NaN;
  let lastY = NaN;
  let lastDistance = 0;

  /** How near the shape is, or 0 on it. Leaves out everything further than `within`, and gives Infinity if nothing is nearer. */
  const nearest = (x: number, y: number, finest: number, within: number): number => {
    let best = Infinity;
    let limit = within;
    let top = 4;
    stack[0] = x;
    stack[1] = y;
    stack[2] = 1;
    stack[3] = toBox(x, y);
    for (let tried = 0; top > 0; tried++) {
      if (tried > MOST_PIECES) return 0;
      top -= 4;
      const px = stack[top];
      const py = stack[top + 1];
      const size = stack[top + 2];
      const distance = stack[top + 3];
      if (distance >= limit) continue;
      const last = size * radius < finest;
      if (last && distance <= 0) return 0;
      const dx = px - pointX;
      const dy = py - pointY;
      best = Math.min(best, size * Math.sqrt(dx * dx + dy * dy));
      if (last) continue;
      if (extra) {
        const away = size * extra(px, py);
        // A bare line would be too thin to see.
        if (away < 2 * finest) return 0;
        best = Math.min(best, away);
      }
      limit = Math.min(limit, best * CLOSE_ENOUGH);
      const from = top;
      for (const copy of back) {
        const u = px - copy.e;
        const v = py - copy.f;
        const nextX = copy.a * u + copy.b * v;
        const nextY = copy.c * u + copy.d * v;
        const nextSize = size * copy.size;
        const next = nextSize * toBox(nextX, nextY);
        if (next >= limit) continue;
        // The nearest goes on top, to be tried first.
        let at = top;
        for (; at > from && stack[at - 1] < next; at -= 4) for (let k = 0; k < 4; k++) stack[at + k] = stack[at + k - 4];
        stack[at] = nextX;
        stack[at + 1] = nextY;
        stack[at + 2] = nextSize;
        stack[at + 3] = next;
        top += 4;
      }
    }
    return best;
  };

  return (x: number, y: number, maxLevels: number): number => {
    const finest = radius * 2 ** -maxLevels;
    // Pictures go pixel by pixel, and the shape cannot be much further away than it was from the pixel before.
    const moved = Math.hypot(x - lastX, y - lastY);
    const within = 1.5 * (lastDistance + moved + 3 * finest);
    let distance = nearest(x, y, finest, Number.isNaN(within) ? Infinity : within);
    if (distance > within) distance = nearest(x, y, finest, Infinity);
    lastX = x;
    lastY = y;
    lastDistance = distance;
    return distance === 0 ? INSIDE : Math.max(0, 4 - (1.5 * Math.log(distance / radius)) / LOG_3);
  };
}
