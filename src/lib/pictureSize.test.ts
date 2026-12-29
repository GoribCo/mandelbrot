import { describe, expect, it } from "vitest";
import { LEAST_SIDE, MOST_CANVAS_SIDE, MOST_SIDE, isLarge, lay, nearestSide, readSide, usualSize } from "./pictureSize.ts";

const wide = { width: 1200, height: 800 };

describe("picture sizes", () => {
  it("takes whole numbers within the limits, and nothing else", () => {
    expect(readSide(String(LEAST_SIDE))).toBe(LEAST_SIDE);
    expect(readSide(String(MOST_SIDE))).toBe(MOST_SIDE);
    for (const entered of [String(LEAST_SIDE - 1), String(MOST_SIDE + 1), "", "-500", "500.5", "1e3", "abc"]) expect(readSide(entered)).toBeNull();
    expect(readSide("5000", MOST_CANVAS_SIDE)).toBeNull();
  });

  it("moves other numbers to the nearest one allowed", () => {
    expect(nearestSide("12", 1000)).toBe(LEAST_SIDE);
    expect(nearestSide("99999", 1000)).toBe(MOST_SIDE);
    expect(nearestSide("99999", 1000, MOST_CANVAS_SIDE)).toBe(MOST_CANVAS_SIDE);
    expect(nearestSide("640.4", 1000)).toBe(640);
    expect(nearestSide("", 1000)).toBe(1000);
  });

  it("lays posters like the chart, and keeps screens as they are", () => {
    expect(usualSize("a3", wide)).toEqual({ width: 4961, height: 3508 });
    expect(usualSize("a3", { width: 400, height: 800 })).toEqual({ width: 3508, height: 4961 });
    expect(usualSize("phone", wide)).toEqual({ width: 1440, height: 3120 });
    expect(usualSize("view", wide)).toEqual({ width: 2400, height: 1600 });
    expect(lay({ width: 3000, height: 1000 }, false)).toEqual({ width: 1000, height: 3000 });
  });

  it("knows what fits on a canvas", () => {
    expect(isLarge({ width: MOST_CANVAS_SIDE, height: MOST_CANVAS_SIDE })).toBe(false);
    expect(isLarge(usualSize("desktop", wide))).toBe(false);
    expect(isLarge(usualSize("a3", wide))).toBe(true);
  });
});
