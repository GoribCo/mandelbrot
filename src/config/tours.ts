import { TOURS } from "../generated/tours.ts";
import { fixed, parseFixed } from "../lib/fixed.ts";
import type { FractalKind } from "../lib/formulas.ts";
import { homeView, type ViewState } from "../lib/view.ts";
import { findFractal } from "./fractals.ts";

/** The middle of a small copy of the Mandelbrot set, about 1e-92 across, inside two layers of spirals. */
const DEEP = {
  x: "-0.7756837680090537974694835039347410457282464966549662698225761363683423450623261412863582903587998339736405911003",
  y: "0.1364673682946901247332744096178487651977721116985577391945925782146659558502102395851678554230283917556048854940",
};

/** What a stop shows: a fractal's whole view, one of its places, or a zoom into the deep place above. */
interface Stop {
  fractal: FractalKind;
  place?: string;
  zoom?: number;
}

/** Guided tours of the explorer, from contents/tours/. Their words are in the same order. */
export { TOURS };
export type TourId = keyof typeof TOURS;
export const TOUR_IDS = Object.keys(TOURS) as TourId[];

export function findTour(id: string | null): TourId | null {
  return TOUR_IDS.find((tour) => tour === id) ?? null;
}

/** What a stop shows, in the given colours. */
export function tourView(id: TourId, stop: number, paletteId: string): ViewState {
  const { fractal, place, zoom } = TOURS[id][stop] as Stop;
  const home = homeView(fractal, paletteId);
  if (zoom) return { ...home, x: parseFixed(DEEP.x)!, y: parseFixed(DEEP.y)!, zoom };
  if (!place) return home;
  const at = findFractal(fractal)!.places.find(({ id }) => id === place)!;
  return { ...home, x: fixed(at.x), y: fixed(at.y), zoom: at.zoom, params: { ...home.params, ...at.params } };
}
