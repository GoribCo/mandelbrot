import { describe, expect, it } from "vitest";
import {
  INSIDE, buffalo, burningShip, celtic, mandelbrot, multibrot, newton, orbit, phoenix, quadratic,
  renderRows, tricorn,
} from "./formulas.ts";

const params = { juliaRe: -0.8, juliaIm: 0.156, phoenixC: 0.5667, phoenixP: -0.5, power: 3 };

describe("mandelbrot", () => {
  it.each([[0, 0], [-1, 0], [-2, 0], [0.25, 0], [0, 1], [-0.1226, 0.7449], [-1.7549, 0]])(
    "keeps %f + %fi inside", (x, y) => expect(mandelbrot(x, y, 2000)).toBe(INSIDE));
  it.each([[0.26, 0], [1, 1], [-2.01, 0], [0.4, 0.4]])(
    "lets %f + %fi escape", (x, y) => expect(mandelbrot(x, y, 2000)).toBeGreaterThanOrEqual(0));
  it("is symmetric about the real axis", () =>
    expect(mandelbrot(-0.75, 0.2, 500)).toBe(mandelbrot(-0.75, -0.2, 500)));
  it("agrees with the plain loop, so the shortcuts are sound", () => {
    for (let x = -2; x <= 0.6; x += 0.0371)
      for (let y = 0; y <= 1.2; y += 0.0413)
        expect(mandelbrot(x, y, 400)).toBe(quadratic(0, 0, x, y, 400));
  });
  it("varies smoothly where the step count changes", () => {
    let last = mandelbrot(0.5, 0.6, 500);
    for (let x = 0.5; x < 2; x += 0.0005) {
      const value = mandelbrot(x, 0.6, 500);
      expect(Math.abs(value - last)).toBeLessThan(0.05);
      last = value;
    }
  });
});

describe("the other escape-time sets", () => {
  it("draws the unit disc for c = 0", () => {
    expect(quadratic(0.99, 0, 0, 0, 500)).toBe(INSIDE);
    expect(quadratic(1.01, 0, 0, 0, 500)).toBeGreaterThan(0);
  });
  it("matches Mandelbrot at power 2", () => {
    for (const [x, y] of [[0.3, 0.5], [-0.8, 0.3], [1, 0]])
      expect(multibrot(x, y, 2, 300)).toBeCloseTo(mandelbrot(x, y, 300), 6);
  });
  it("gives a multibrot set (power - 1)-fold symmetry", () => {
    const turn = (2 * Math.PI) / 3;
    const [x, y] = [0.7, 0.5];
    expect(multibrot(x * Math.cos(turn) - y * Math.sin(turn), x * Math.sin(turn) + y * Math.cos(turn), 4, 300))
      .toBeCloseTo(multibrot(x, y, 4, 300), 6);
  });
  it("gives the tricorn threefold symmetry", () => {
    const turn = (2 * Math.PI) / 3;
    const [x, y] = [0.6, 0.8];
    expect(tricorn(x * Math.cos(turn) - y * Math.sin(turn), x * Math.sin(turn) + y * Math.cos(turn), 300))
      .toBeCloseTo(tricorn(x, y, 300), 6);
  });
  it("matches Mandelbrot for the burning ship on the real axis", () =>
    expect(burningShip(0.5, 0, 300)).toBe(mandelbrot(0.5, 0, 300)));
  it("mirrors the strict burning ship definition", () => {
    const strict = (cx: number, cy: number) => {
      let [x, y, n] = [0, 0, 0];
      while (x * x + y * y <= 65536 && n < 300) {
        [x, y] = [x * x - y * y + cx, 2 * Math.abs(x) * Math.abs(y) + cy];
        n++;
      }
      return n === 300 && x * x + y * y <= 65536;
    };
    for (let x = -2; x < 1; x += 0.13)
      for (let y = -1; y < 2; y += 0.17)
        expect(burningShip(x, y, 300) === INSIDE).toBe(strict(x, -y));
  });
});

describe("celtic, buffalo and phoenix", () => {
  /** Whether an orbit stays bounded, straight from the definition. */
  const stays = (step: (x: number, y: number) => [number, number]) => {
    let [x, y] = [0, 0];
    for (let n = 0; n < 300; n++) {
      [x, y] = step(x, y);
      if (x * x + y * y > 65536) return false;
    }
    return true;
  };
  const grid: Array<[number, number]> = [];
  for (let x = -2; x < 1; x += 0.13) for (let y = -1.5; y < 1.5; y += 0.17) grid.push([x, y]);

  it("folds the real part for celtic", () => {
    for (const [cx, cy] of grid)
      expect(celtic(cx, cy, 300) === INSIDE)
        .toBe(stays((x, y) => [Math.abs(x * x - y * y) + cx, 2 * x * y + cy]));
  });
  it("makes celtic symmetric about the real axis", () =>
    expect(celtic(-0.9, 0.7, 300)).toBe(celtic(-0.9, -0.7, 300)));
  it("folds both parts for buffalo, upside down", () => {
    for (const [cx, cy] of grid)
      expect(buffalo(cx, cy, 300) === INSIDE)
        .toBe(stays((x, y) => [Math.abs(x * x - y * y) + cx, Math.abs(2 * x * y) - cy]));
  });
  it("turns phoenix into a Julia set when nothing is remembered", () => {
    for (const [x, y] of grid)
      expect(phoenix(x, y, -0.8, 0, 300)).toBe(quadratic(y, x, -0.8, 0, 300));
  });
  it("adds the step before last for phoenix", () => {
    // From 2: 4 + 1 = 5, then 25 + 1 + 3 * 2 = 32, then 1024 + 1 + 3 * 5 = 1040, which escapes.
    expect(phoenix(0, 2, 1, 3, 2)).toBe(INSIDE);
    expect(phoenix(0, 2, 1, 3, 3)).toBeCloseTo(3 - Math.log2(Math.log(1040) / Math.log(256)), 9);
  });
  it("makes phoenix symmetric left to right", () =>
    expect(phoenix(0.4, 0.9, 0.5667, -0.5, 300)).toBe(phoenix(-0.4, 0.9, 0.5667, -0.5, 300)));
});

describe("newton", () => {
  it("finds the nearest root from close by", () => {
    for (let root = 0; root < 5; root++) {
      const angle = (2 * Math.PI * root) / 5;
      expect(newton(1.05 * Math.cos(angle), 1.05 * Math.sin(angle), 5, 80).root).toBe(root);
    }
  });
  it("never settles from zero", () => expect(newton(0, 0, 3, 80).value).toBe(INSIDE));
});

describe("renderRows", () => {
  const picture = {
    kind: "mandelbrot" as const, params, maxIterations: 100,
    centerX: -0.65, centerY: 0.1, pixelSize: 0.05, width: 60, height: 41,
  };
  it("gives the same pixels in bands as in one go", () => {
    const whole = renderRows({ ...picture, rowStart: 0, rowEnd: 41 }).values;
    const top = renderRows({ ...picture, rowStart: 0, rowEnd: 17 }).values;
    const rest = renderRows({ ...picture, rowStart: 17, rowEnd: 41 }).values;
    expect([...top, ...rest]).toEqual([...whole]);
  });
  it("puts the positive imaginary axis at the top", () => {
    const { values } = renderRows({ ...picture, centerX: 0, centerY: 0, kind: "burning-ship", width: 1, height: 3, pixelSize: 1, rowStart: 0, rowEnd: 3 });
    expect(values[0]).toBeCloseTo(burningShip(0, 1, 100), 4);
    expect(values[2]).toBeCloseTo(burningShip(0, -1, 100), 4);
  });
});

it("orbit follows z² + c and stops after escaping", () => {
  expect(orbit(-1, 0, 4)).toEqual([[0, 0], [-1, 0], [0, 0], [-1, 0], [0, 0]]);
  expect(orbit(2, 0, 50).length).toBeLessThan(5);
});
