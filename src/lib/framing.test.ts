import { describe, expect, it } from "vitest";
import { toNumber } from "./fixed.ts";
import { catchAngle, drag, pixelSizeIn, placeOf, plainAngle, type Framing } from "./framing.ts";
import { homeView, maxZoomFor, shift } from "./view.ts";

const start: Framing = { view: { ...homeView("mandelbrot"), zoom: 50 }, angle: 0, turned: false };
const hand = { x: 0, y: 0, spread: 1, angle: 0 };
const moved = (framing: Framing) => [toNumber(framing.view.x - start.view.x), toNumber(framing.view.y - start.view.y)];

/** Checks with `placeOf` that a point under one grip has gone to the other. */
function follows(framing: Framing, pixelSize: number, from: typeof hand, to: typeof hand) {
  const next = drag(framing, pixelSize, from, to);
  const place = placeOf(framing, pixelSize, next, (pixelSize * framing.view.zoom) / next.view.zoom);
  const turn = (place.angle * Math.PI) / 180;
  expect(place.x + place.scale * (from.x * Math.cos(turn) - from.y * Math.sin(turn))).toBeCloseTo(to.x, 5);
  expect(place.y + place.scale * (from.x * Math.sin(turn) + from.y * Math.cos(turn))).toBeCloseTo(to.y, 5);
  return next;
}

describe("framing", () => {
  it("moves the picture with the hand, also when turned", () => {
    const right = moved(drag(start, 0.001, hand, { ...hand, x: 100 }));
    expect(right[0]).toBeCloseTo(-0.1, 9);
    expect(right[1]).toBeCloseTo(0, 9);
    // After a quarter turn clockwise, the plane's right points down.
    const turned = moved(drag({ ...start, angle: 90 }, 0.001, hand, { ...hand, y: 100 }));
    expect(turned[0]).toBeCloseTo(-0.1, 9);
    expect(turned[1]).toBeCloseTo(0, 9);
  });

  it("keeps the point under two fingers there while they zoom and turn", () => {
    const next = follows({ ...start, angle: 20 }, 0.001, { x: 30, y: -50, spread: 80, angle: 10 }, { x: -12, y: 44, spread: 200, angle: 73 });
    expect(next.angle).toBe(83);
    expect(next.view.zoom).toBeCloseTo(125, 6);
  });

  it("holds on where the zoom ends, and in very deep places", () => {
    const deep = (zoom: number) => ({ ...start, view: { ...start.view, zoom } });
    expect(follows(deep(maxZoomFor("mandelbrot")), 1e-103, { ...hand, x: 40 }, { ...hand, x: 60, spread: 8 }).view.zoom).toBe(1e100);
    follows({ ...deep(1e40), angle: -33 }, 1e-43, { ...hand, x: 40 }, { ...hand, y: 90, spread: 3 });
  });

  it("fits the chart in, and the same way after the frame has turned with it", () => {
    const shown = { width: 1000, height: 800 };
    const upright = pixelSizeIn(start, { width: 1440, height: 3120 }, shown);
    expect(pixelSizeIn({ ...start, turned: true }, { width: 3120, height: 1440 }, shown)).toBe(upright);
  });

  it("places a drawn picture where it was drawn, until something changes", () => {
    expect(placeOf(start, 0.01, start, 0.01)).toEqual({ x: 0, y: 0, scale: 1, angle: 0 });
    expect(placeOf(start, 0.01, { ...start, view: shift(start.view, 1, 0) }, 0.01).x).toBeCloseTo(-100, 6);
  });

  it("names angles from -180 to 180", () => expect([0, 180, 190, 360, -90, -270, 725].map(plainAngle)).toEqual([0, 180, -170, 0, -90, 90, 5]));

  it("stops at quarter turns, but not for single steps", () => {
    expect([catchAngle(90, 2), catchAngle(90, 0), catchAngle(40, 87), catchAngle(-100, -178), catchAngle(90, 5)]).toEqual([0, 0, 90, -180, 5]);
    expect([catchAngle(0, 1), catchAngle(1, 2), catchAngle(90, 89)]).toEqual([1, 2, 89]);
  });
});
