import { describe, expect, it } from "vitest";
import {
  INSIDE, buffalo, burningShip, celtic, mandelbrot, multibrot, newton, orbit, phoenix, quadratic,
  lyapunov, lyapunovExponent, magnet, nova, renderRows, tricorn,
} from "./formulas.ts";

const params = { juliaRe: -0.8, juliaIm: 0.156, phoenixC: 0.5667, phoenixP: -0.5, power: 3, sequence: "AB" };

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

describe("nova", () => {
  it("settles at once when nothing is added, as it starts on a root", () => expect(nova(0, 0, 3, 200)).toBe(0));
  it("settles only where one step leaves z in place", () => {
    // z - (z³ - 1) / 3z² + c = z has to hold at the end, so check it from the definition.
    for (const [cx, cy] of [[0.5, 0], [0.3, 0.4], [1, -1]]) {
      expect(nova(cx, cy, 3, 500)).toBeGreaterThan(0);
      let [x, y] = [1, 0];
      for (let n = 0; n < 500; n++) {
        const [sx, sy] = [x * x - y * y, 2 * x * y];
        const m = sx * sx + sy * sy;
        [x, y] = [(2 * x + sx / m) / 3 + cx, (2 * y - sy / m) / 3 + cy];
      }
      const [sx, sy] = [x * x - y * y, 2 * x * y];
      const m = sx * sx + sy * sy;
      expect((sx / m - x) / 3 + cx).toBeCloseTo(0, 9);
      expect((-sy / m - y) / 3 + cy).toBeCloseTo(0, 9);
    }
  });
  it("is symmetric about the real axis", () => expect(nova(-0.4, 0.3, 3, 300)).toBeCloseTo(nova(-0.4, -0.3, 3, 300), 9));
  it("varies smoothly where the step count changes", () => {
    let last = nova(0.5, 0.5, 3, 500);
    for (let x = 0.5; x < 1.5; x += 0.0005) {
      const value = nova(x, 0.5, 3, 500);
      expect(Math.abs(value - last)).toBeLessThan(0.1);
      last = value;
    }
  });
});

describe("magnet", () => {
  it("keeps c = 1 inside, where 0 is a fixed point", () => expect(magnet(1, 0, 500)).toBe(INSIDE));
  it("counts both escaping and settling on 1 as water", () => {
    expect(magnet(6, 0, 500)).toBeGreaterThanOrEqual(0); // settles on 1
    expect(magnet(2.95, 0, 500)).toBeGreaterThanOrEqual(0); // escapes
  });
  it("agrees with the plain formula", () => {
    for (let cx = -1; cx < 4; cx += 0.31)
      for (let cy = 0.05; cy < 2.5; cy += 0.29) {
        let [x, y] = [0, 0];
        let stays = true;
        for (let n = 0; n < 300 && stays; n++) {
          const [tx, ty, bx, by] = [x * x - y * y + cx - 1, 2 * x * y + cy, 2 * x + cx - 2, 2 * y + cy];
          const m = bx * bx + by * by;
          const [qx, qy] = [(tx * bx + ty * by) / m, (ty * bx - tx * by) / m];
          [x, y] = [qx * qx - qy * qy, 2 * qx * qy];
          stays = x * x + y * y <= 65536 && Math.hypot(x - 1, y) >= 1e-4;
        }
        expect(magnet(cx, cy, 300) === INSIDE).toBe(stays);
      }
  });
});

describe("lyapunov", () => {
  it("matches the known exponents of the logistic map", () => {
    // At r = 4 it is ln 2. Where the value settles on 1 - 1/r, it is ln |2 - r|.
    expect(lyapunovExponent(3.9999999, 3.9999999, "AB", 200000)).toBeCloseTo(Math.log(2), 1);
    expect(lyapunovExponent(2.5, 2.5, "AB", 1600)).toBeCloseTo(Math.log(0.5), 6);
    expect(lyapunovExponent(2.9, 2.9, "AAB", 1600)).toBeCloseTo(Math.log(0.9), 6);
  });
  it("counts chaos as inside, and settled values as outside", () => {
    expect(lyapunov(3.99, 3.99, "AB", 1600)).toBe(INSIDE);
    expect(lyapunov(2.5, 2.8, "AB", 1600)).toBeGreaterThan(0);
  });
  it("treats runaway growth as chaos", () => expect(lyapunov(4.5, 4.5, "AB", 600)).toBe(INSIDE));
  it("applies the rates in the order given", () =>
    expect(lyapunovExponent(2.4, 3.3, "AAB", 1600)).not.toBeCloseTo(lyapunovExponent(2.4, 3.3, "AB", 1600), 3));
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
