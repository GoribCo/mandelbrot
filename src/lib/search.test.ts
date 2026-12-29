import { expect, it } from "vitest";
import { findIn, type SearchList } from "./search.ts";

const LIST: SearchList = [
  { slug: "mandelbrot", id: "", name: "ম্যান্ডেলব্রট সেট", english: "Mandelbrot set", of: "ম্যান্ডেলব্রট পরিবার" },
  { slug: "phoenix", id: "", name: "Phönix", english: "Phoenix", of: "Julia-Mengen" },
  { slug: "burning-ship", id: "", name: "Burning Ship", of: "Ships and shields" },
  { slug: "burning-ship", id: "armada", name: "The armada", of: "Burning Ship fractal" },
  { slug: "collatz", id: "sailor", name: "Sailor's ship", of: "Collatz fractal" },
];
const names = (typed: string) => findIn(LIST, typed).map(({ slug, id }) => id || slug);

it("shows the fractals, without their places, before anything is typed", () => {
  expect(names("  ")).toEqual(["mandelbrot", "phoenix", "burning-ship"]);
});

it("finds names with or without accents, in the language or in English", () => {
  expect(names("PHONIX")).toEqual(["phoenix"]);
  expect(names("phö")).toEqual(["phoenix"]);
  expect(names("ব্রট")).toEqual(["mandelbrot"]);
  expect(names("mandel")).toEqual(["mandelbrot"]);
});

it("puts names above what they belong to, and fractals above places", () => {
  expect(names("ship")).toEqual(["burning-ship", "sailor", "armada"]);
  expect(names("sailors")).toEqual(["sailor"]);
});

it("needs every word", () => {
  expect(names("armada burning")).toEqual(["armada"]);
  expect(names("armada julia")).toEqual([]);
});
