import { describe, expect, it } from "vitest";
import { FRACTALS } from "../config/fractals.ts";
import {
  MAX_ZOOM, explorerHref, homeView, parseView, pixelSizeFor, serialiseView, zoomAt,
} from "./view.ts";

const read = (text: string) => parseView(new URLSearchParams(text));

describe("view links", () => {
  it("restores every fractal's home view", () => {
    for (const { slug } of FRACTALS) expect(read(serialiseView(homeView(slug)))).toEqual(homeView(slug));
  });
  it("keeps all settings", () => {
    const view = {
      ...homeView("julia", "ember"), x: 0.123, y: -0.4, zoom: 250, iterations: 900,
      params: { ...homeView("julia").params, juliaRe: 0.285, juliaIm: 0.01 },
    };
    expect(read(serialiseView(view))).toEqual(view);
  });
  it("keeps the phoenix constants", () => {
    const view = homeView("phoenix");
    const changed = { ...view, params: { ...view.params, phoenixC: 0.1, phoenixP: 0.6 } };
    expect(read(serialiseView(changed))).toEqual(changed);
  });
  it("keeps the order of a Lyapunov fractal, and refuses one it does not offer", () => {
    const view = homeView("lyapunov");
    const changed = { ...view, params: { ...view.params, sequence: "AABAB" } };
    expect(read(serialiseView(changed))).toEqual(changed);
    expect(read("f=lyapunov&s=XYZ").params.sequence).toBe("AB");
  });
  it("keeps the constant of every fractal that has one", () => {
    const view = homeView("mcmullen");
    const changed = { ...view, params: { ...view.params, juliaRe: 0.14, juliaIm: -0.3, power: 5 } };
    expect(read(serialiseView(changed))).toEqual(changed);
  });
  it("keeps the number of levels within its own range", () => {
    expect(read("f=sierpinski-carpet&i=2").iterations).toBe(2);
    expect(read("f=sierpinski-carpet&i=900").iterations).toBe(40);
    expect(read("f=mandelbrot&i=2").iterations).toBe(20);
  });
  it("lands within a pixel at the deepest zoom", () => {
    const view = { ...homeView("mandelbrot"), x: -0.74364388703715102, y: 0.13182590420533012, zoom: MAX_ZOOM };
    const back = read(serialiseView(view));
    const pixel = pixelSizeFor(view, 1600, 1000);
    expect(Math.abs(back.x - view.x)).toBeLessThan(pixel);
    expect(Math.abs(back.y - view.y)).toBeLessThan(pixel);
  });
  it("falls back on bad input", () => {
    expect(read("f=nope&x=abc&y=&z=Infinity&i=&p=zzz")).toEqual(homeView("mandelbrot"));
    expect(read("z=1e99").zoom).toBe(MAX_ZOOM);
    expect(read("f=newton&n=2.6").params.power).toBe(3);
  });
  it("links to every listed place", () => {
    for (const { slug, places } of FRACTALS)
      for (const place of places) {
        const view = read(explorerHref(slug, place).split("?")[1]);
        const pixel = pixelSizeFor(view, 1600, 1000);
        expect(Math.abs(view.x - place.x)).toBeLessThan(pixel);
        expect(Math.abs(view.y - place.y)).toBeLessThan(pixel);
        expect(view.params).toMatchObject(place.params ?? {});
      }
  });
});

describe("zooming", () => {
  it("keeps the point under the cursor still", () => {
    const view = homeView("mandelbrot");
    const next = zoomAt(view, 8, 0.4, -0.3);
    expect(next.x + 0.4 / 8).toBeCloseTo(view.x + 0.4, 12);
    expect(next.y - 0.3 / 8).toBeCloseTo(view.y - 0.3, 12);
  });
  it("does not drift at the limit", () => {
    const view = { ...homeView("mandelbrot"), zoom: MAX_ZOOM };
    expect(zoomAt(view, 2, 0.1, 0.1)).toEqual(view);
  });
  it("still tells neighbouring pixels apart at the limit, on a large screen", () => {
    for (const { slug } of FRACTALS) {
      const pixel = pixelSizeFor({ kind: slug, zoom: MAX_ZOOM }, 3840, 2160);
      expect(1.9 + pixel).not.toBe(1.9);
      expect(1.9 + 2 * pixel).not.toBe(1.9 + pixel);
    }
  });
});
