import { describe, expect, it } from "vitest";
import { deepPicture, renderBand } from "./deep.ts";
import { fixed, formatFixed, multiply, parseFixed, toNumber, type Fixed } from "./fixed.ts";
import { mandelbrot } from "./fractals/rules/mandelbrot.ts";
import { INSIDE, smooth } from "./fractals/tools/escape.ts";

describe("exact positions", () => {
  it("reads and writes decimals without losing digits", () => {
    const long = `-0.${"7436438870371587".repeat(6)}`;
    expect(formatFixed(parseFixed(long)!, 96)).toBe(long);
    expect(formatFixed(parseFixed("1.5e-3")!, 5)).toBe("0.00150");
    expect(formatFixed(fixed(-2), 0)).toBe("-2");
    for (const value of [0, 0.1, -1.75, 3e-104, 123.456]) expect(toNumber(fixed(value))).toBeCloseTo(value, 15);
    expect(toNumber(fixed(3e-104)) / 3e-104).toBeCloseTo(1, 10);
  });
  it("refuses anything else", () => {
    for (const text of ["", ".", "abc", "Infinity", "1e", "0x10", "1".repeat(300)]) expect(parseFixed(text)).toBeNull();
  });
});

/** The slow way: every step exact. */
function exact(zx: Fixed, zy: Fixed, cx: Fixed, cy: Fixed, steps: number): number {
  for (let n = 0; n < steps; n++) {
    const x = multiply(zx, zx) - multiply(zy, zy) + cx;
    zy = 2n * multiply(zx, zy) + cy;
    zx = x;
    const m = toNumber(zx) ** 2 + toNumber(zy) ** 2;
    if (m > 65536) return smooth(n, m, 2);
  }
  return INSIDE;
}

const GRID = [-0.5, -0.31, -0.12, 0.07, 0.26, 0.45];

/** Compares a coarse grid of a picture with the slow way, and returns how many values it has. */
function compare(x: Fixed, y: Fixed, size: number, steps: number, constant?: { x: Fixed; y: Fixed }): number {
  const value = deepPicture({ x, y, constant }, size, steps);
  const seen = new Set<number>();
  for (const across of GRID)
    for (const up of GRID) {
      const px = x + fixed(across * size);
      const py = y + fixed(up * size);
      const right = constant ? exact(px, py, constant.x, constant.y, steps) : exact(0n, 0n, px, py, steps);
      const got = value(across * size, up * size);
      if (right === INSIDE) expect(got).toBe(INSIDE);
      else expect(Math.abs(got - right)).toBeLessThan(0.01);
      seen.add(Math.round(right * 100));
    }
  return seen.size;
}

describe("turned pictures", () => {
  const [width, height] = [6, 4];
  const picture = { kind: "mandelbrot" as const, params: { juliaRe: 0, juliaIm: 0, phoenixC: 0, phoenixP: 0, power: 2, sequence: "AB", rule: "z", fixed: false }, zoom: 1, maxIterations: 300, centerX: -0.7463, centerY: 0.1102, pixelSize: 0.002, rowStart: 0 };
  const exact = { x: fixed(-0.7463), y: fixed(0.1102) };

  it.each([["ordinary", undefined], ["exact", exact]])("move every pixel clockwise, the %s way", (_, place) => {
    const draw = (turns: number, w: number, h: number) => [...renderBand({ ...picture, exact: place, angle: turns * 90, width: w, height: h, rowEnd: h }).values];
    let before = draw(0, width, height);
    let [w, h] = [width, height];
    for (const turns of [1, 2, 3, 4]) {
      const after = draw(turns, h, w);
      // The top left corner goes to the top right.
      before.forEach((value, i) => expect(after[(i % w) * h + h - 1 - Math.floor(i / w)]).toBeCloseTo(value, 2));
      before = after;
      [w, h] = [h, w];
    }
  });
});

describe("deep pictures", () => {
  // The tip of a branch, where c = i: the same shape at every depth.
  const zero = 0n;
  const one = fixed(1);
  it("match ordinary numbers where those still work", () => {
    const value = deepPicture({ x: fixed(-0.7436438870371), y: fixed(0.1318259042053) }, 1e-6, 3000);
    for (const across of GRID)
      for (const up of GRID)
        expect(value(across * 1e-6, up * 1e-6)).toBeCloseTo(mandelbrot(-0.7436438870371 + across * 1e-6, 0.1318259042053 + up * 1e-6, 3000), 0);
  });
  for (const digits of [14, 30, 60, 100])
    it(`match the exact Mandelbrot set 1e${digits} deep`, () => {
      expect(compare(zero, one, 10 ** -digits, digits * 12)).toBeGreaterThan(15);
    });
  it("match the exact Julia set, near 0 and away from it", () => {
    const c = { x: zero, y: one };
    // i -> -1 + i -> -i -> -1 + i: a point of the Julia set of i.
    expect(compare(zero, one, 1e-60, 700, c)).toBeGreaterThan(15);
    // The slow way squares these differences, so it needs twice the digits that it shows.
    expect(compare(zero, zero, 1e-40, 700, c)).toBeGreaterThan(15);
    const curly = { x: fixed(-0.8), y: fixed(0.156) };
    expect(compare(fixed(0.1), fixed(0.2), 1e-4, 3000, curly)).toBeGreaterThan(15);
    expect(compare(fixed(0.1), fixed(0.2), 1e-14, 3000, curly)).toBeGreaterThan(0);
  });
  it("follow the view as it moves, without a new start", () => {
    for (const step of [0, 1, 5, 40]) compare(zero + fixed(step * 1e-40), one, 1e-40, 500);
  });
});
