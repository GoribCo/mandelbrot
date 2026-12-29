import { describe, expect, it } from "vitest";
import { FRACTALS } from "../config/fractals.ts";
import { randomSpot, spotView } from "./randomPlace.ts";
import { DEEP_FROM } from "./view.ts";
import { parseView, serialiseView } from "./viewLink.ts";

describe("random places", () => {
  it("shows another fractal every time, and reaches all of them", () => {
    let before = -1;
    const seen = new Set<number>();
    for (let i = 0; i < 2000; i++) {
      const { fractal } = randomSpot(() => ((i * 0.618) % 1));
      expect(fractal).not.toBe(before);
      seen.add(before = fractal);
    }
    expect(seen.size).toBe(FRACTALS.length);
  });

  it("gives a view that a link can hold, in the visitor's colours if there are any", () => {
    for (const random of [0, 0.3, 0.7, 0.9999]) {
      const spot = randomSpot(() => random);
      const view = spotView(spot);
      expect(view.zoom).toBeLessThan(DEEP_FROM);
      expect(parseView(new URLSearchParams(serialiseView(view)))).toEqual(view);
      expect(spotView(spot, "ember").paletteId).toBe("ember");
    }
  });
});
