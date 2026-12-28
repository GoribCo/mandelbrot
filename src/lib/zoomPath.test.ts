import { describe, expect, it } from "vitest";
import { tourView } from "../config/tours.ts";
import { fixed, toNumber } from "./fixed.ts";
import { homeView, pixelSizeFor } from "./view.ts";
import { ease, planZoom } from "./zoomPath.ts";

const size = { width: 1080, height: 1920 };
const shown = { width: 900, height: 700 };
const near = { ...homeView("mandelbrot"), x: fixed(-0.743643887037151), y: fixed(0.13182590420533), zoom: 40000 };

describe("planZoom", () => {
  for (const [name, view] of [["an ordinary place", near], ["the deepest tour stop", tourView("dive", 4, "chart")]] as const)
    it(`fits every picture around the still point, down to ${name}`, () => {
      const path = planZoom(view, size, shown, 20, 30);
      const last = path.pictureView(path.pictures - 1);
      expect(last.x).toBe(view.x);
      expect(last.y).toBe(view.y);
      for (let i = 0; i + 1 < path.pictures; i++) {
        const [outer, inner] = [path.pictureView(i), path.pictureView(i + 1)];
        expect(inner.zoom / outer.zoom).toBeCloseTo(path.step, 9);
        const pixel = pixelSizeFor(outer, size.width, size.height);
        // Where the inner picture's centre shows in the outer one, against where a frame draws it.
        expect(toNumber(inner.x - outer.x) / pixel).toBeCloseTo(path.still.x * (1 - 1 / path.step), 3);
        expect(-toNumber(inner.y - outer.y) / pixel).toBeCloseTo(path.still.y * (1 - 1 / path.step), 3);
      }
    });
  it("starts with the whole fractal and ends on the view, never going back", () => {
    const path = planZoom(near, size, shown, 10, 30);
    const zoomAt = (i: number) => {
      const { picture, scale } = path.frame(i);
      expect(scale).toBeGreaterThanOrEqual(1);
      expect(scale).toBeLessThanOrEqual(path.step);
      return path.pictureView(picture).zoom * scale;
    };
    expect(zoomAt(0)).toBeCloseTo(1, 6);
    expect(path.frame(path.frames - 1)).toEqual({ picture: path.pictures - 1, scale: 1 });
    for (let i = 1; i < path.frames; i++) expect(zoomAt(i)).toBeGreaterThanOrEqual(zoomAt(i - 1) * (1 - 1e-9));
  });
  it("keeps the still point in the frame when the view is off to the side", () => {
    const path = planZoom({ ...near, x: fixed(3.9) }, size, shown, 10, 30);
    expect(Math.abs(path.still.x)).toBeLessThan(size.width / 2);
  });
});

it("eases without jumps", () => {
  for (let t = 0; t < 1; t += 0.01) expect(ease(t + 0.01) - ease(t)).toBeLessThan(0.012);
  expect([ease(0), ease(0.5), ease(1)]).toEqual([0, expect.closeTo(0.5), 1]);
});
