import { describe, expect, it } from "vitest";
import { renderRows } from "./render.ts";
import { gasket } from "./rules/apollonian-gasket.ts";
import { fern } from "./rules/barnsley-fern.ts";
import { biomorph } from "./rules/biomorph.ts";
import { buffalo } from "./rules/buffalo.ts";
import { burningShip } from "./rules/burning-ship.ts";
import { cellColony } from "./rules/cell-colony.ts";
import { celtic } from "./rules/celtic.ts";
import { chebyshevFlowers } from "./rules/chebyshev-flowers.ts";
import { collatz } from "./rules/collatz.ts";
import { coralReef } from "./rules/coral-reef.ts";
import { cosineMandelbrot } from "./rules/cosine-mandelbrot.ts";
import { doublePendulum } from "./rules/double-pendulum.ts";
import { dragon } from "./rules/dragon-curve.ts";
import { exponentialJulia } from "./rules/exponential-julia.ts";
import { exponentialPetals } from "./rules/exponential-petals.ts";
import { feather } from "./rules/feather.ts";
import { glynn } from "./rules/glynn.ts";
import { hermanRings } from "./rules/herman-rings.ts";
import { flake } from "./rules/hexaflake.ts";
import { kali } from "./rules/kali.ts";
import { kleinianSpirals } from "./rules/kleinian-spirals.ts";
import { koch } from "./rules/koch-snowflake.ts";
import { lambda } from "./rules/lambda.ts";
import { lyapunov, lyapunovExponent } from "./rules/lyapunov.ts";
import { magnet2 } from "./rules/magnet-2.ts";
import { magnetJulia } from "./rules/magnet-julia.ts";
import { magnet } from "./rules/magnet.ts";
import { mandelbrot, orbit, quadratic } from "./rules/mandelbrot.ts";
import { manowar } from "./rules/manowar.ts";
import { mcmullen } from "./rules/mcmullen.ts";
import { multibrot } from "./rules/multibrot.ts";
import { newtonArches } from "./rules/newton-arches.ts";
import { newtonBlossoms } from "./rules/newton-blossoms.ts";
import { newton } from "./rules/newton.ts";
import { novaJulia } from "./rules/nova-julia.ts";
import { nova } from "./rules/nova.ts";
import { perpendicularShip } from "./rules/perpendicular-ship.ts";
import { phoenix } from "./rules/phoenix.ts";
import { pickoverStalks } from "./rules/pickover-stalks.ts";
import { powerTower } from "./rules/power-tower.ts";
import { ringPlumes } from "./rules/ring-plumes.ts";
import { carpet } from "./rules/sierpinski-carpet.ts";
import { triangle } from "./rules/sierpinski-triangle.ts";
import { silkMandelbrot } from "./rules/silk-mandelbrot.ts";
import { sineJulia } from "./rules/sine-julia.ts";
import { sineSquare } from "./rules/sine-square.ts";
import { spider } from "./rules/spider.ts";
import { teardrop } from "./rules/teardrop.ts";
import { tricorn } from "./rules/tricorn.ts";
import { INSIDE } from "./tools/escape.ts";
import { autoIterations } from "../view.ts";

const params = { juliaRe: -0.8, juliaIm: 0.156, phoenixC: 0.5667, phoenixP: -0.5, power: 3, sequence: "AB", rule: "z", fixed: false };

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

describe("spider, lambda and perpendicular ship", () => {
  it("follows the spider's two rules", () => {
    for (let cx = -2.4; cx < 1; cx += 0.17)
      for (let cy = -1.5; cy < 1.5; cy += 0.19) {
        let [x, y, kx, ky, stays] = [0, 0, cx, cy, true];
        for (let n = 0; n < 200 && stays; n++) {
          [x, y] = [x * x - y * y + kx, 2 * x * y + ky];
          [kx, ky] = [kx / 2 + x, ky / 2 + y];
          stays = x * x + y * y <= 65536;
        }
        expect(spider(cx, cy, 200) === INSIDE).toBe(stays);
      }
  });
  it("matches lambda to Mandelbrot at c = l/2 - l²/4", () => {
    for (let lx = -1.9; lx < 4; lx += 0.23)
      for (let ly = 0.03; ly < 1.8; ly += 0.21) {
        const [cx, cy] = [lx / 2 - (lx * lx - ly * ly) / 4, ly / 2 - (lx * ly) / 2];
        expect(lambda(lx, ly, 600) === INSIDE).toBe(mandelbrot(cx, cy, 600) === INSIDE);
      }
  });
  it("folds only the imaginary part for the perpendicular ship", () => {
    for (let cx = -2; cx < 1; cx += 0.13)
      for (let cy = -1.5; cy < 1.5; cy += 0.17) {
        let [x, y, stays] = [0, 0, true];
        for (let n = 0; n < 300 && stays; n++) {
          [x, y] = [x * x - y * y + cx, 2 * x * Math.abs(y) + cy];
          stays = x * x + y * y <= 65536;
        }
        expect(perpendicularShip(cx, cy, 300) === INSIDE).toBe(stays);
      }
  });
});

describe("magnet type 2", () => {
  it("gives the plain formula's first step", () => {
    // From 0 the first value is (k / (k + 1))² with k = (c - 1)(c - 2). c = 1.5 gives k = -1/4, so 1/9.
    let z = 0;
    const [c, k] = [1.5, -0.25];
    const step = () => ((z ** 3 + 3 * (c - 1) * z + k) / (3 * z * z + 3 * (c - 2) * z + k + 1)) ** 2;
    z = step();
    expect(z).toBeCloseTo(1 / 9, 12);
    for (let n = 0; n < 400; n++) z = step();
    expect(magnet2(1.5, 0, 400) === INSIDE).toBe(Math.abs(z - 1) > 1e-4 && Math.abs(z) < 256);
  });
  it("keeps c = 1 and c = 2 inside, where 0 is a fixed point", () => {
    expect(magnet2(1, 0, 300)).toBe(INSIDE);
    expect(magnet2(2, 0, 300)).toBe(INSIDE);
  });
  it("is symmetric about the real axis", () => expect(magnet2(1.9, 0.9, 300)).toBeCloseTo(magnet2(1.9, -0.9, 300), 6));
});

describe("sine, collatz and power tower", () => {
  it("repeats the sine pattern every 2 pi", () => {
    for (const [x, y] of [[0.4, 1.1], [1.3, 0.8], [-0.9, 2]])
      expect(sineJulia(x + 2 * Math.PI, y, 1, 0.3, 40)).toBeCloseTo(sineJulia(x, y, 1, 0.3, 40), 4);
  });
  it("draws everything to 0 when the sine's constant is small", () => expect(sineJulia(0.5, 0.2, 0.5, 0, 300)).toBe(INSIDE));
  it("keeps whole numbers inside for collatz, as they all reach the loop 4, 2, 1", () => {
    for (const n of [1, 2, 3, 6, 7, 12]) expect(collatz(n, 0, 300)).toBe(INSIDE);
  });
  it("lets collatz escape up and down", () => expect(collatz(0.3, 2, 300)).toBeGreaterThanOrEqual(0));
  it("knows where a real power tower settles", () => {
    expect(powerTower(Math.SQRT2, 0, 2000)).toBe(INSIDE);
    expect(powerTower(1.44, 0, 2000)).toBe(INSIDE);
    expect(powerTower(1.5, 0, 2000)).toBeGreaterThan(0);
  });
});

describe("biomorph and mcmullen", () => {
  it("keeps the ordinary Julia set inside a biomorph", () => expect(biomorph(0, 0, 0.1, 0, 3, 300)).toBe(INSIDE));
  it("adds points that leave along an axis, and leaves out those on a diagonal", () => {
    expect(biomorph(3, 0, 0, 0, 3, 300)).toBe(INSIDE);
    const eighth = 2 * Math.SQRT1_2;
    expect(biomorph(eighth, eighth, 0, 0, 5, 300)).toBeGreaterThanOrEqual(0);
  });
  it("throws points near zero out of a mcmullen set", () => {
    expect(mcmullen(0, 0, 0.01, 0, 3, 300)).toBe(0);
    expect(mcmullen(0.05, 0.02, 0.01, 0, 3, 300)).toBeGreaterThanOrEqual(0);
  });
  it("gives a mcmullen set 2d-fold symmetry", () => {
    const turn = Math.PI / 3;
    const [x, y] = [0.8, 0.21];
    expect(mcmullen(x * Math.cos(turn) - y * Math.sin(turn), x * Math.sin(turn) + y * Math.cos(turn), -0.05, 0, 3, 300))
      .toBeCloseTo(mcmullen(x, y, -0.05, 0, 3, 300), 5);
  });
});

describe("feather, manowar, herman rings and kali", () => {
  it("gives the feather half-turn symmetry, but no mirror line", () => {
    expect(feather(0.9, 0.38, 500)).toBeCloseTo(feather(-0.9, -0.38, 500), 6);
    expect(feather(1.3, 0.9, 500)).not.toBeCloseTo(feather(1.3, -0.9, 500), 1);
    expect(feather(0, 0, 500)).toBe(INSIDE);
  });
  it("adds the step before last for manowar, starting from c twice", () => {
    // From 6 and 6: 36 + 6 + 6 = 48, then 2304 + 6 + 6 = 2316, which escapes.
    expect(manowar(6, 0, 1)).toBe(INSIDE);
    expect(manowar(6, 0, 2)).toBeCloseTo(2 - Math.log2(Math.log(2316) / Math.log(256)), 9);
    expect(manowar(-0.4, 0.3, 500)).toBe(manowar(-0.4, -0.3, 500));
  });
  it("keeps the ring of a herman ring as land, with water inside and outside", () => {
    const [cx, cy] = [-0.749390888, -0.662127855];
    for (let k = 0; k < 24; k++) expect(hermanRings(Math.cos(k * 0.26), Math.sin(k * 0.26), cx, cy, 5000)).toBe(INSIDE);
    for (const [x, y] of [[0, 0], [0.1, 0.1], [4, 0], [12, 3], [0.25, 0]]) expect(hermanRings(x, y, cx, cy, 500)).toBeGreaterThanOrEqual(0);
  });
  it("treats zero and infinity alike in herman rings", () => {
    // Turning the plane inside out about the unit circle changes nothing.
    const [x, y] = [2.9, 2.4];
    const m = x * x + y * y;
    expect(hermanRings(x / m, y / m, 0.6, 0.8, 500)).toBeCloseTo(hermanRings(x, y, 0.6, 0.8, 500), 4);
  });
  it("folds kali into four equal quarters", () => {
    for (const [x, y] of [[-0.7, 0.4], [0.7, -0.4], [-0.7, -0.4]]) expect(kali(x, y, -0.6, -1, 60)).toBe(kali(0.7, 0.4, -0.6, -1, 60));
  });
  it("gives every point of kali a colour, which more steps hardly change", () => {
    for (let x = 0; x < 2; x += 0.093) for (let y = 0; y < 1.5; y += 0.087) {
      const value = kali(x, y, -0.6, -1, 60);
      expect(value).toBeGreaterThanOrEqual(0);
      expect(Math.abs(kali(x, y, -0.6, -1, 1000) - value)).toBeLessThan(0.3);
    }
  });
  it("keeps the detail of kali clear at every depth, apart from calm patches", () => {
    const at = [[0.9, 0.9], [0.31, 0.77], [1.13, 0.42], [0.52, 1.21], [1.4, 1.1], [0.2, 0.3], [0.71, 0.13]];
    for (const zoom of [1, 1e2, 1e4, 1e6, 1e9, 1e12]) {
      const steps = autoIterations("kali", zoom);
      const spreads = at.map(([x, y]) => {
        const values = Array.from({ length: 400 }, (_, i) =>
          kali(x + ((i % 20) / 20 - 0.5) * 4 / zoom, y + (Math.floor(i / 20) / 20 - 0.5) * 3 / zoom, -0.6, -1, steps, zoom)).sort((a, b) => a - b);
        return values[380] - values[20];
      }).sort((a, b) => a - b);
      expect(spreads[3]).toBeGreaterThan(5);
    }
  });
});

describe("rules coloured by nearness, direction or jumps", () => {
  /** How far the middle nine tenths of the values in a small view are apart, seen as colours are. */
  const spread = (value: (x: number, y: number) => number, x: number, y: number, size: number) => {
    const values = Array.from({ length: 400 }, (_, i) => value(x + ((i % 20) / 20 - 0.5) * size, y + (Math.floor(i / 20) / 20 - 0.5) * size))
      .filter((v) => v !== INSIDE).map(Math.sqrt).sort((a, b) => a - b);
    return values[Math.floor(values.length * 0.95)] - values[Math.floor(values.length * 0.05)];
  };

  it("grows without end towards the trap", () => {
    // From 0.3 + 0.2i with c = 0 the first step is 0.05 + 0.12i, which is nearest the vertical axis for good.
    const [x, y] = [0.3, 0.2];
    expect(pickoverStalks(x, y, 0, 0, 1)).toBeCloseTo((1.05 * Math.log(1 + 1 / 0.05)) ** 2, 9);
    expect(ringPlumes(x, y, 0, 0, 1)).toBeCloseTo((1.05 * Math.log(1 + 1 / 0.27)) ** 2, 9);
    expect(ringPlumes(Math.sqrt(0.4), 0, 0, 0, 1)).toBeGreaterThan(500);
  });
  it("keeps the detail of a trap clear at every depth", () => {
    // The point 1 - a, where z² + c = z, is on the edge of every such set. Turning about it gives the same picture at each size.
    const fixedPoint = (cx: number, cy: number) => {
      const [dx, dy] = [1 - 4 * cx, -4 * cy];
      const size = Math.hypot(dx, dy);
      const re = Math.sqrt((size + dx) / 2);
      return [(1 + re) / 2, (Math.sign(dy) * Math.sqrt((size - dx) / 2)) / 2];
    };
    for (const zoom of [1e2, 1e4, 1e6, 1e8, 1e10]) {
      const steps = autoIterations("pickover-stalks", zoom);
      const [ax, ay] = fixedPoint(-0.39, 0.587);
      expect(spread((x, y) => pickoverStalks(x, y, -0.39, 0.587, steps, zoom), ax, ay, 3 / zoom)).toBeGreaterThan(1.5);
      const [bx, by] = fixedPoint(0.285, 0.013);
      expect(spread((x, y) => ringPlumes(x, y, 0.285, 0.013, steps, zoom), bx, by, 3 / zoom)).toBeGreaterThan(1.5);
    }
  });
  it("gives silk the land of the Mandelbrot set, and water without bands", () => {
    for (let x = -2; x < 0.6; x += 0.093) for (let y = -1.2; y < 1.2; y += 0.087)
      expect(silkMandelbrot(x, y, 600) === INSIDE).toBe(mandelbrot(x, y, 600) === INSIDE);
    let last = silkMandelbrot(0.5, 0.6, 500);
    for (let x = 0.5; x < 2; x += 0.0005) {
      const value = silkMandelbrot(x, 0.6, 500);
      expect(Math.abs(value - last)).toBeLessThan(1);
      last = value;
    }
  });
  it("adds nothing on a root, and more for every jump", () => {
    expect(chebyshevFlowers(1, 0, 100)).toBe(0);
    expect(chebyshevFlowers(-0.5, Math.sqrt(3) / 2, 100)).toBeCloseTo(0, 9);
    expect(chebyshevFlowers(0.05, 0.02, 200)).toBeGreaterThan(chebyshevFlowers(1.2, 0.1, 200));
    expect(newtonArches(0, 0, 100)).toBe(0);
    expect(novaJulia(1, 0, 0, 0, 4, 100)).toBe(0);
  });
  it("turns chebyshev's flowers by a third without a change, and moves the arches by 2 pi", () => {
    const [x, y, turn] = [0.7, 0.45, (2 * Math.PI) / 3];
    expect(chebyshevFlowers(x * Math.cos(turn) - y * Math.sin(turn), x * Math.sin(turn) + y * Math.cos(turn), 300)).toBeCloseTo(chebyshevFlowers(x, y, 300), 6);
    expect(newtonArches(2, 1 + 2 * Math.PI, 300)).toBeCloseTo(newtonArches(2, 1, 300), 6);
  });
  it("counts long walks in newton's arches without a jump", () => {
    for (const x of [40, 41, 55, 300]) expect(newtonArches(x + 1e-6, 1, 300)).toBeCloseTo(newtonArches(x - 1e-6, 1, 300), 3);
  });
  it("settles nova julia only where a step leaves z in place", () => {
    const stays = novaJulia(0.9, 0.3, 0.1, 0.1, 3, 500);
    expect(stays).toBeGreaterThan(0);
    // The push is what Newton's method takes back there.
    let [x, y] = [0.9, 0.3];
    const step = () => {
      const [sx, sy] = [x * x - y * y, 2 * x * y];
      const m = sx * sx + sy * sy;
      return [(2 * x + sx / m) / 3 + 0.1, (2 * y - sy / m) / 3 + 0.1];
    };
    for (let n = 0; n < 300; n++) [x, y] = step();
    expect(step()[0]).toBeCloseTo(x, 9);
    expect(step()[1]).toBeCloseTo(y, 9);
  });
});

describe("newton blossoms, magnet julia, cell colony, petals, sine square and coral", () => {
  it("finds the nearest of the eight roots, at 1 and 2 by turns", () => {
    for (let root = 0; root < 8; root++) {
      const [far, angle] = [root % 2 ? 2 : 1, (root * Math.PI) / 4];
      const [x, y] = [far * Math.cos(angle), far * Math.sin(angle)];
      const [x4, y4] = [x ** 4 - 6 * x * x * y * y + y ** 4, 4 * x * y * (x * x - y * y)];
      expect(x4 * x4 - y4 * y4 + 15 * x4 - 16).toBeCloseTo(0, 9);
      expect(newtonBlossoms(1.02 * x, 1.02 * y, 80).root).toBe(root);
      expect(newtonBlossoms(1.02 * x, 1.02 * y, 80).value).toBeLessThan(6);
    }
    expect(newtonBlossoms(0, 0, 80).value).toBe(INSIDE);
  });
  it("starts magnet julia where magnet has got to after a step", () => {
    const [cx, cy] = [1.6, 0.8];
    // From 0 the first value is ((c - 1) / (c - 2))².
    const m = (cx - 2) ** 2 + cy * cy;
    const [qx, qy] = [((cx - 1) * (cx - 2) + cy * cy) / m, (cy * (cx - 2) - (cx - 1) * cy) / m];
    expect(magnetJulia(qx * qx - qy * qy, 2 * qx * qy, cx, cy, 500) === INSIDE).toBe(magnet(cx, cy, 501) === INSIDE);
    expect(magnetJulia(1, 0, cx, cy, 500)).toBeGreaterThanOrEqual(0);
  });
  it("gives the cell colony threefold symmetry, and throws zero out", () => {
    const [x, y, turn] = [0.8, 0.21, (2 * Math.PI) / 3];
    expect(cellColony(x * Math.cos(turn) - y * Math.sin(turn), x * Math.sin(turn) + y * Math.cos(turn), 0.25, 0, 300)).toBeCloseTo(cellColony(x, y, 0.25, 0, 300), 5);
    expect(cellColony(0, 0, 0.17, 0.1, 300)).toBe(0);
  });
  it("throws points beside zero out of the petals, and not those above it", () => {
    expect(exponentialPetals(0.1, 0, 0.5, 0.4, 300)).toBeLessThan(1);
    expect(exponentialPetals(0, 0.1, 0.5, 0.4, 300)).not.toBeLessThan(1);
    expect(exponentialPetals(0.7, 0.3, 0.5, 0.4, 300)).toBe(exponentialPetals(-0.7, -0.3, 0.5, 0.4, 300));
  });
  it("draws the sine of a square the same after half a turn", () => {
    expect(sineSquare(1.1, 0.6, 0, 0.7, 300)).toBe(sineSquare(-1.1, -0.6, 0, 0.7, 300));
    expect(sineSquare(0.2, 0.1, 0, 0, 300)).toBe(INSIDE);
  });
  it("draws coral back to zero for a small constant, and loses it to the right", () => {
    expect(coralReef(-1, 0.3, 0.5, 0, 500)).toBe(INSIDE);
    expect(coralReef(8, 0, 0.5, 0, 500)).toBeLessThan(1);
  });
});

describe("double pendulum and kleinian spirals", () => {
  it("never flips a pendulum with too little energy, and flips one from near the top", () => {
    expect(doublePendulum(0.5, 0.5, 5000)).toBe(INSIDE);
    expect(doublePendulum(3, 2.5, 5000)).toBeGreaterThan(0);
  });
  it("mirrors the pendulum, and repeats it after a full turn", () => {
    expect(doublePendulum(-2.4, -1.7, 500)).toBeCloseTo(doublePendulum(2.4, 1.7, 500), 9);
    expect(doublePendulum(2.4 + 2 * Math.PI, 1.7, 500)).toBeCloseTo(doublePendulum(2.4, 1.7, 500), 6);
  });
  it("starts the lower rod with the speed-up that gravity gives", () => {
    // With the upper rod straight down and the lower one just off it, no flip can come. Straight up, neither rod is pushed.
    expect(doublePendulum(0, 1.9, 2000)).toBe(INSIDE);
    expect(doublePendulum(Math.PI, 0, 50)).toBe(INSIDE);
  });
  it("shifts the kleinian strip by 2, and turns it by half", () => {
    const [a, b] = [1.9586, 0.0113];
    for (const [x, y] of [[0.02, 0.05], [0.3, 1.2], [-0.4, 0.7], [0.1, 1.9]]) {
      expect(kleinianSpirals(x + 2, y, a, b, 500)).toBeCloseTo(kleinianSpirals(x, y, a, b, 500), 3);
      expect(kleinianSpirals(-b - x, a - y, a, b, 500)).toBeCloseTo(kleinianSpirals(x, y, a, b, 500), 3);
    }
  });
});

describe("shapes built in levels", () => {
  /** How many rounds passed before the circle or hole at a point. The shade has three rings in each. */
  const round = (value: number) => Math.floor(value / 3);

  it("puts the gasket's next circle where Descartes' theorem says", () => {
    const k = 1 / (2 * Math.sqrt(3) - 3);
    const next = -1 + 2 * k + 2 * Math.sqrt(k * k - 2 * k);
    const [radius, distance] = [1 / next, 1 - 1 / next];
    // The gap at the bottom, between the outer circle and two of the first three.
    for (let i = 0; i < 24; i++) {
      const angle = 0.1 + (i * Math.PI) / 12;
      const at = (scale: number) =>
        round(gasket(scale * radius * Math.cos(angle), -distance + scale * radius * Math.sin(angle), 3, 300));
      expect(at(0.5)).toBe(1);
      expect(at(0.999)).toBe(1);
      expect(at(1.001)).not.toBe(1);
    }
  });
  it("starts the gasket with its ring, its middle and the outside", () => {
    for (const count of [3, 5, 8])
      for (const [x, y] of [[0, 0], [0, 0.7], [2, 0]]) expect(round(gasket(x, y, count, 60))).toBe(0);
  });
  it("counts the carpet's holes by size", () => {
    expect(round(carpet(0, 0, 9))).toBe(1);
    expect(round(carpet(2 / 3, 2 / 3, 9))).toBe(2);
    expect(round(carpet(8 / 9, -2 / 3 - 2 / 9, 9))).toBe(3);
    expect(carpet(1 / 3 + 1e-9, 1, 9)).toBe(INSIDE);
  });
  it("leaves 8/9 of the carpet after each round", () => {
    const size = 243;
    for (const levels of [1, 2, 3]) {
      let land = 0;
      for (let i = 0; i < size; i++)
        for (let j = 0; j < size; j++)
          if (carpet((2 * i + 1) / size - 1, (2 * j + 1) / size - 1, levels) === INSIDE) land++;
      expect(land / size ** 2).toBeCloseTo((8 / 9) ** levels, 9);
    }
  });
  it("gives the snowflake 8/5 of its triangle's area", () => {
    const size = 900;
    let land = 0;
    for (let i = 0; i < size; i++)
      for (let j = 0; j < size; j++)
        if (koch((2.4 * (i + 0.5)) / size - 1.2, (2.4 * (j + 0.5)) / size - 1.2, 14) === INSIDE) land++;
    const triangle = (3 * Math.sqrt(3)) / 4;
    expect(((land / size ** 2) * 2.4 ** 2) / triangle).toBeCloseTo(8 / 5, 2);
  });
  it("puts the snowflake's points and bays where they belong", () => {
    expect(koch(0, 0.999, 40)).toBe(INSIDE);
    expect(koch(0, 1.001, 40)).toBeGreaterThan(0);
    expect(koch(1 / Math.sqrt(3) - 0.001, 0, 40)).toBe(INSIDE);
    expect(koch(1 / Math.sqrt(3) + 0.001, 0, 40)).toBeGreaterThan(0);
  });
});

describe("teardrop, cosine, exponential and glynn", () => {
  it("puts the Mandelbrot point c at 1/c", () => {
    for (const [cx, cy] of [[-0.7, 0.4], [0.3, 0.5], [-1.76, 0.03], [0.1, 0.2]]) {
      const m = cx * cx + cy * cy;
      expect(teardrop(cx / m, -cy / m, 400)).toBeCloseTo(mandelbrot(cx, cy, 400), 5);
    }
    expect(teardrop(0, 0, 400)).toBe(0);
    expect(teardrop(4.01, 0, 400)).toBe(INSIDE);
    expect(teardrop(3.9, 0, 400)).toBeGreaterThan(0);
  });
  it("keeps small constants of the cosine inside, and mirrors the rest", () => {
    expect(cosineMandelbrot(0.5, 0, 400)).toBe(INSIDE);
    expect(cosineMandelbrot(1, 2.5, 400)).toBeGreaterThanOrEqual(0);
    expect(cosineMandelbrot(1, 2.5, 400)).toBeCloseTo(cosineMandelbrot(-1, 2.5, 400), 6);
  });
  it("lets the exponential settle up to 1/e, and not beyond", () => {
    expect(exponentialJulia(0, 0, 0.36, 0, 2000)).toBe(INSIDE);
    expect(exponentialJulia(0, 0, 0.38, 0, 2000)).toBeGreaterThan(0);
    expect(exponentialJulia(0.3, 0.2 + 2 * Math.PI, -2.5, 1.5, 60)).toBeCloseTo(exponentialJulia(0.3, 0.2, -2.5, 1.5, 60), 4);
  });
  it("mirrors the glynn set, and lets far points go", () => {
    expect(glynn(0.2, 0.7, -0.2, 0, 900)).toBeCloseTo(glynn(0.2, -0.7, -0.2, 0, 900), 5);
    expect(glynn(3, 1, -0.2, 0, 900)).toBeGreaterThan(0);
  });
});

describe("triangle, flake, dragon and fern", () => {
  const share = (inside: (x: number, y: number) => boolean, [left, bottom, width, height]: number[], size: number) => {
    let land = 0;
    for (let i = 0; i < size; i++)
      for (let j = 0; j < size; j++) if (inside(left + (width * (i + 0.5)) / size, bottom + (height * (j + 0.5)) / size)) land++;
    return (land / size ** 2) * width * height;
  };
  it("leaves 3/4 of the triangle after each round", () => {
    const whole = (3 * Math.sqrt(3)) / 4;
    for (const levels of [1, 3])
      expect(share((x, y) => triangle(x, y, levels) === INSIDE, [-1, -0.6, 2, 1.7], 500) / whole).toBeCloseTo(0.75 ** levels, 2);
  });
  it("makes flakes of as many copies as fit", () => {
    const area = (corners: number, levels: number) => share((x, y) => flake(x, y, corners, levels) === INSIDE, [-1.05, -1.05, 2.1, 2.1], 500);
    const golden = (3 - Math.sqrt(5)) / 2;
    expect(area(6, 1) / ((3 * Math.sqrt(3)) / 2)).toBeCloseTo(7 / 9, 2);
    expect(area(5, 1) / (2.5 * Math.sin(0.4 * Math.PI))).toBeCloseTo(6 * golden ** 2, 2);
    expect(flake(0, 0, 8, 5)).toBeGreaterThan(0);
  });
  it("gives the dragon an area of 1/2, and both its ends", () => {
    expect(share((x, y) => dragon(x, y, 13) === INSIDE, [-0.4, -0.4, 1.7, 1.5], 300)).toBeCloseTo(0.5, 1);
    expect(dragon(0, 0, 20)).toBe(INSIDE);
    expect(dragon(1, 0, 20)).toBe(INSIDE);
    expect(dragon(0.5, -0.4, 20)).toBeGreaterThan(0);
  });
  it("keeps every point of the fern that the four rules reach", () => {
    let [x, y] = [0, 0];
    let seed = 7;
    for (let i = 0; i < 3000; i++) {
      seed = (seed * 16807) % 2147483647;
      const pick = seed % 100;
      if (pick < 1) [x, y] = [0, 0.16 * y];
      else if (pick < 80) [x, y] = [0.85 * x + 0.04 * y, -0.04 * x + 0.85 * y + 1.6];
      else if (pick < 90) [x, y] = [0.2 * x - 0.26 * y, 0.23 * x + 0.22 * y + 1.6];
      else [x, y] = [-0.15 * x + 0.28 * y, 0.26 * x + 0.24 * y + 0.44];
      expect(fern(x, y, 12)).toBe(INSIDE);
    }
    expect(fern(-1, 0.5, 12)).toBeGreaterThan(0);
  });
  it("grows towards the shape by about 1.5 for each time 3 times nearer", () => {
    // Below the foot of the stem, which is the nearest part there.
    expect(fern(0, -0.01, 16) - fern(0, -0.03, 16)).toBeCloseTo(1.5, 1);
  });
});

describe("renderRows", () => {
  const picture = {
    kind: "mandelbrot" as const, params, maxIterations: 100, zoom: 1,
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
