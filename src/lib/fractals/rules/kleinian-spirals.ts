import { INSIDE } from "../tools/escape.ts";
import type { FractalRule } from "../types.ts";

/** Two points nearer than this are the same. */
const SAME = 1e-9;

/**
 * The limit set of a group made by two moves of the plane, drawn the way Jos Leys described. a + bi is the number that
 * fixes the group. Each step shifts z sideways into the middle tile of a strip 0 to a high, turns it half round if it
 * is in the upper half, and then turns the plane inside out. A point that leaves the strip was in a disc outside
 * the limit set, and the value is how many steps that took. One that swaps between two spots never leaves.
 */
export function kleinianSpirals(x: number, y: number, a: number, b: number, maxIterations: number): number {
  const lean = Math.abs(b) / a;
  const sign = b >= 0 ? 1 : -1;
  // The border between the halves is no straight line. This curve comes close enough.
  const swing = (sign * (2 * a - 1.95)) / 4;
  const bend = 7.2 - (1.95 - a) * 15;
  let [lastX, lastY, olderX, olderY] = [Infinity, Infinity, Infinity, Infinity];
  for (let n = 0; n < maxIterations; n++) {
    const along = x + lean * y + 1;
    x += -2 * Math.floor(along / 2);
    const side = x + b / 2;
    if (y >= a / 2 + swing * Math.sign(side) * (1 - Math.exp(-bend * Math.abs(side)))) {
      x = -b - x;
      y = a - y;
    }
    const m = x * x + y * y;
    if (m === 0) return n;
    x = -b + x / m;
    y = a - y / m;
    if (Math.abs(x - olderX) + Math.abs(y - olderY) < SAME) return INSIDE;
    if (y < 0) return n + Math.min(0.99, -y);
    if (y > a) return n + Math.min(0.99, y - a);
    olderX = lastX;
    olderY = lastY;
    lastX = x;
    lastY = y;
  }
  return INSIDE;
}

export const kleinianSpiralsRule: FractalRule = {
  value: (x, y, maxIterations, { phoenixC, phoenixP }) => kleinianSpirals(x, y, phoenixC, phoenixP, maxIterations),
  gpu: `
float value(vec2 p) {
  vec2 z = p;
  float a = uPhoenix.x;
  float b = uPhoenix.y;
  float lean = abs(b) / a;
  float swing = (b >= 0.0 ? 1.0 : -1.0) * (2.0 * a - 1.95) / 4.0;
  float bend = 7.2 - (1.95 - a) * 15.0;
  vec2 last = vec2(1e30);
  vec2 older = vec2(1e30);
  for (int n = 0; n < uLimit; n++) {
    z.x -= 2.0 * floor((z.x + lean * z.y + 1.0) / 2.0);
    float side = z.x + 0.5 * b;
    if (z.y >= 0.5 * a + swing * sign(side) * (1.0 - exp(-bend * abs(side)))) z = vec2(-b, a) - z;
    if (z == vec2(0.0)) return float(n);
    z = vec2(-b, a) + vec2(1.0, -1.0) * z / dot(z, z);
    if (abs(z.x - older.x) + abs(z.y - older.y) < 1e-5) return INSIDE;
    if (z.y < 0.0) return float(n) + min(0.99, -z.y);
    if (z.y > a) return float(n) + min(0.99, z.y - a);
    older = last;
    last = z;
  }
  return INSIDE;
}`,
};
