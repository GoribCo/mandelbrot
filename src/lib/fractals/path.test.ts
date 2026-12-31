import { describe, expect, it } from "vitest";
import { FRACTALS, OWN } from "../config/fractals.ts";
import { isTyped, ruleOf, type FractalKind } from "./index.ts";
import { programOf } from "./ownFormula.ts";
import { INSIDE } from "./tools/escape.ts";
import { followPoint, hasPath } from "./path.ts";

const STEPS = 2000;
/** Every point has a colour in these, whether it leaves or not. */
const NO_LAND: readonly FractalKind[] = ["pickover-stalks", "ring-plumes"];
/** Those where settling also counts as water. Their paths end in a loop there. */
const SETTLING: readonly FractalKind[] = ["newton", "newton-blossoms", "nova", "nova-julia", "chebyshev-flowers", "newton-arches", "magnet", "magnet-julia", "magnet-2", "herman-rings"];

describe.each([...FRACTALS, OWN].filter(({ slug }) => hasPath(slug)).map((fractal) => [fractal.slug, fractal] as const))("%s", (slug, { home, params }) => {
  // A formula from contents/ that does not grow is drawn by how soon it settles.
  const settles = SETTLING.includes(slug) || (isTyped(slug) && !(programOf(params.rule).degree > 1));
  it("agrees with the chart on which points leave, and when", () => {
    let left = 0;
    let agreed = 0;
    let all = 0;
    for (let i = 0; i < 17; i++) for (let j = 0; j < 13; j++) {
      const x = home.x + home.width * ((i + 0.37) / 17 - 0.5);
      const y = home.y + home.height * ((j + 0.41) / 13 - 0.5);
      const { end, points } = followPoint(slug, x, y, params, STEPS);
      if (end.type === "leaves") left++;
      if (slug === "newton") {
        expect(end).toMatchObject({ type: "loop", points: { length: 1 } });
        continue;
      }
      const value = ruleOf(slug).value(x, y, STEPS, params, 1);
      all++;
      if (settles) {
        if (end.type === "leaves") expect(value).not.toBe(INSIDE);
        agreed++;
      } else if (NO_LAND.includes(slug)) {
        expect(value).toBeGreaterThanOrEqual(0);
        agreed++;
      } else if (slug === "silk-mandelbrot") {
        // Its value is a direction, not a number of steps.
        if ((value === INSIDE) === (end.type !== "leaves")) agreed++;
      } else if (slug === "biomorph") {
        // Its creature is made of points that leave along an axis.
        if (value !== INSIDE) expect(end.type).toBe("leaves");
        agreed++;
      } else if ((value === INSIDE) === (end.type !== "leaves")) {
        if (end.type === "leaves" && slug !== "power-tower") expect(Math.abs(end.steps - value)).toBeLessThanOrEqual(1.3);
        agreed++;
      }
      expect(points.length).toBeLessThanOrEqual(201);
    }
    // Chaotic points may part ways through rounding.
    if (all) expect(agreed / all).toBeGreaterThan(0.97);
    if (!settles) expect(left).toBeGreaterThan(0);
  });
});

it("finds the loops of the Mandelbrot set", () => {
  const { params } = FRACTALS[0];
  const loopAt = (x: number, y: number) => {
    const { end } = followPoint("mandelbrot", x, y, params, 250);
    return end.type === "loop" ? end.points.length : end.type;
  };
  expect(loopAt(0.1, 0.1)).toBe(1);
  expect(loopAt(-1, 0.05)).toBe(2);
  expect(loopAt(-0.122, 0.745)).toBe(3);
  expect(loopAt(-1.543689, 0)).toBe("stays");
  expect(loopAt(1, 1)).toBe("leaves");
});
