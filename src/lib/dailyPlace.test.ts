import { expect, it } from "vitest";
import { FRACTALS } from "../config/fractals.ts";
import { dayNumber, placeForDay } from "./dailyPlace.ts";

it("changes at midnight, by the visitor's own calendar", () => {
  const night = dayNumber(new Date(2027, 1, 28, 23, 59));
  expect(dayNumber(new Date(2027, 1, 28, 0, 0))).toBe(night);
  expect(dayNumber(new Date(2027, 2, 1, 0, 0))).toBe(night + 1);
});

it("shows every place once, and another fractal every day", () => {
  const places = FRACTALS.flatMap(({ slug, places }) => places.map(() => slug));
  const days = places.map((_, i) => placeForDay(20000 + i, places.length));
  expect(new Set(days).size).toBe(places.length);
  days.forEach((place, i) => i && expect(places[place]).not.toBe(places[days[i - 1]]));
  for (const count of [1, 2, 6]) expect(new Set([0, 1, 2, 3, 4, 5].map((day) => placeForDay(day, count))).size).toBe(count);
});
