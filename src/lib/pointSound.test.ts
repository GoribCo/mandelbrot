import { expect, it } from "vitest";
import { followPoint } from "../fractals/path.ts";
import { notesFor } from "./pointSound.ts";
import { homeView } from "./view.ts";

const tune = (x: number, y: number) => notesFor(followPoint("mandelbrot", x, y, homeView("mandelbrot").params, 500));

it("repeats the tune of a loop", () => {
  const pitches = tune(-0.12, 0.75).map(({ pitch }) => pitch).slice(12);
  expect(new Set(pitches.slice(0, 3)).size).toBe(3);
  expect(pitches.slice(3, 6)).toEqual(pitches.slice(0, 3));
});

it("rises when a point runs away, and stays short for the rest", () => {
  const away = tune(0.5, 0.5);
  expect(away[away.length - 1].pitch).toBeGreaterThan(away[0].pitch + 36);
  for (const [x, y] of [[0, 0], [-1, 0], [0.25, 0], [-0.75, 0.01], [-1.99, 0]]) {
    const notes = tune(x, y);
    expect(notes.length).toBeGreaterThan(3);
    expect(notes.length).toBeLessThanOrEqual(48);
    for (const { pitch, pan } of notes) {
      expect(pitch).toBeGreaterThanOrEqual(45);
      expect(pitch).toBeLessThanOrEqual(100);
      expect(Math.abs(pan)).toBeLessThanOrEqual(1);
    }
  }
});
