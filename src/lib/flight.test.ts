import { describe, expect, it } from "vitest";
import { planFlight } from "./flight.ts";
import { fixed, parseFixed, toNumber } from "./fixed.ts";
import { homeView } from "./view.ts";

const home = homeView("mandelbrot");
const deep = { ...home, x: fixed(-0.743643887037151), y: fixed(0.13182590420533), zoom: 40000 };

describe("planFlight", () => {
  it("starts and ends exactly where it should", () => {
    const flight = planFlight(home, deep)!;
    expect(flight.at(0)).toBe(home);
    expect(flight.at(1)).toBe(deep);
    const almost = flight.at(0.9999);
    expect(Math.abs(toNumber(almost.x - deep.x)) * deep.zoom).toBeLessThan(0.01);
    expect(almost.zoom / deep.zoom).toBeCloseTo(1, 2);
  });

  it("zooms out to cross between two deep places", () => {
    const flight = planFlight(deep, { ...home, x: fixed(0.2865), y: fixed(0.0115), zoom: 40000 })!;
    expect(flight.at(0.5).zoom).toBeLessThan(10);
    for (let t = 0; t <= 1; t += 0.05) expect(Number.isFinite(flight.at(t).zoom)).toBe(true);
  });

  it("reaches the deepest places without losing sight of them", () => {
    const bottom = { ...home, x: parseFixed(`-0.77${"568376800905".repeat(9)}`)!, y: fixed(0.136467), zoom: 1e99 };
    for (const flight of [planFlight(home, bottom)!, planFlight(bottom, home)!, planFlight({ ...bottom, zoom: 1e12 }, bottom)!]) {
      for (let t = 0; t <= 1; t += 0.02) {
        const view = flight.at(t);
        expect(view.zoom).toBeGreaterThan(0.2);
        // Once deep, the goal stays within about a screen of the middle.
        if (view.zoom > 1e6) expect(Math.abs(toNumber(view.x - bottom.x)) * view.zoom).toBeLessThan(3);
        expect(Number.isFinite(view.zoom)).toBe(true);
      }
    }
  });

  it("zooms on the spot, and moves the constant of a Julia set", () => {
    expect(planFlight(home, { ...home, zoom: 100 })!.at(0.5).zoom).toBeCloseTo(10, 5);
    const julia = homeView("julia");
    const other = { ...julia, params: { ...julia.params, juliaRe: 0, juliaIm: 1 } };
    expect(planFlight(julia, other)!.at(0.5).params.juliaRe).toBeCloseTo(-0.4, 5);
  });

  it("cannot fly between fractals", () => {
    expect(planFlight(home, homeView("julia"))).toBeNull();
  });
});
