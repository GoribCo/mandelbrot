import type { FractalKind } from "../lib/formulas.ts";
import { homeView, type ViewState } from "../lib/view.ts";
import { findFractal } from "./fractals.ts";

/** A stop is a fractal's whole view, or one of its places. */
type Stop = readonly [kind: FractalKind, placeId?: string];

/** Guided tours of the explorer. Their words are in src/i18n, in the same order. */
export const TOURS = {
  coast: [["mandelbrot"], ["mandelbrot", "seahorse-valley"], ["mandelbrot", "great-wheel"], ["mandelbrot", "spiral-island"], ["mandelbrot", "west-outpost"]],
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
  const [kind, placeId] = TOURS[id][stop] as Stop;
  const home = homeView(kind, paletteId);
  if (!placeId) return home;
  const { x, y, zoom, params } = findFractal(kind)!.places.find((place) => place.id === placeId)!;
  return { ...home, x, y, zoom, params: { ...home.params, ...params } };
}
