import { fixed, parseFixed } from "../lib/fixed.ts";
import type { FractalKind } from "../lib/formulas.ts";
import { homeView, type ViewState } from "../lib/view.ts";
import { findFractal } from "./fractals.ts";

/** A stop is a fractal's whole view, one of its places, or a zoom into the deep place below. */
type Stop = readonly [kind: FractalKind, at?: string | number];

/** The middle of a small copy of the Mandelbrot set, about 1e-92 across, inside two layers of spirals. */
const DEEP = {
  x: "-0.7756837680090537974694835039347410457282464966549662698225761363683423450623261412863582903587998339736405911003",
  y: "0.1364673682946901247332744096178487651977721116985577391945925782146659558502102395851678554230283917556048854940",
};

/** Guided tours of the explorer. Their words are in src/i18n, in the same order. */
export const TOURS = {
  coast: [["mandelbrot"], ["mandelbrot", "seahorse-valley"], ["mandelbrot", "great-wheel"], ["mandelbrot", "spiral-island"], ["mandelbrot", "west-outpost"]],
  dive: [["mandelbrot"], ["mandelbrot", 1e12], ["mandelbrot", 1e30], ["mandelbrot", 1e69], ["mandelbrot", 3e91]],
  constants: [["julia", "basilica"], ["julia", "rabbit"], ["julia", "dendrite"], ["julia", "frost-wheels"]],
  ships: [["burning-ship"], ["burning-ship", "convoy"], ["burning-ship", "small-ship"], ["burning-ship", "rigging"]],
  rules: [["sierpinski-carpet"], ["sierpinski-carpet", "corner"], ["koch-snowflake"], ["apollonian-gasket"]],
} as const satisfies Record<string, readonly Stop[]>;

export type TourId = keyof typeof TOURS;
export const TOUR_IDS = Object.keys(TOURS) as TourId[];

export function findTour(id: string | null): TourId | null {
  return TOUR_IDS.find((tour) => tour === id) ?? null;
}

/** What a stop shows, in the given colours. */
export function tourView(id: TourId, stop: number, paletteId: string): ViewState {
  const [kind, at] = TOURS[id][stop] as Stop;
  const home = homeView(kind, paletteId);
  if (!at) return home;
  if (typeof at === "number") return { ...home, x: parseFixed(DEEP.x)!, y: parseFixed(DEEP.y)!, zoom: at };
  const { x, y, zoom, params } = findFractal(kind)!.places.find((place) => place.id === at)!;
  return { ...home, x: fixed(x), y: fixed(y), zoom, params: { ...home.params, ...params } };
}
