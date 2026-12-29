/** Picks a place to start from, so that a page looks different on every visit. No React, no DOM. */
import { FRACTALS, type FractalInfo } from "../config/fractals.ts";
import { fixed } from "./fixed.ts";
import { DEEP_FROM, homeView, type ViewState } from "./view.ts";

export interface Spot {
  /** Where the fractal is in the list of all, and the place in the list of its fractal. */
  fractal: number;
  place: number;
}

/** Very deep places take too long to draw for a first picture. */
const SPOTS: Spot[] = FRACTALS.flatMap(({ places }, fractal) =>
  places.flatMap(({ zoom }, place) => (zoom < DEEP_FROM ? [{ fractal, place }] : [])));

let last: Spot | null = null;

/** A place of another fractal than the time before. */
export function randomSpot(random: () => number = Math.random): Spot {
  const choices = SPOTS.filter(({ fractal }) => fractal !== last?.fractal);
  last = choices[Math.floor(random() * choices.length)];
  return last;
}

/** What to show there. `paletteId` is for people who have chosen colours; others see the place in its own. */
export function spotView({ fractal, place }: Spot, paletteId?: string): ViewState {
  const { slug, places }: FractalInfo = FRACTALS[fractal];
  const { x, y, zoom, params, paletteId: own } = places[place];
  const home = homeView(slug, paletteId || own);
  return { ...home, x: fixed(x), y: fixed(y), zoom, params: { ...home.params, ...params } };
}
