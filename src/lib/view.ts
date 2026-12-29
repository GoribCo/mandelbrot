/** A view of a chart: which part of which fractal, how deep and in which colours. viewLink.ts has its form in addresses. No React, no DOM. */
import { FRACTALS, OWN, findFractal, type FractalInfo, type Place } from "../config/fractals.ts";
import type { DeepRequest } from "./deep.ts";
import { fixed, toNumber, type Fixed } from "./fixed.ts";
import type { FractalKind, FractalParams } from "../fractals/index.ts";
import { DEFAULT_PALETTE } from "./palettes.ts";

export interface ViewState {
  kind: FractalKind;
  /** The centre, exactly. */
  x: Fixed;
  y: Fixed;
  zoom: number;
  /** null picks a limit from the zoom. */
  iterations: number | null;
  paletteId: string;
  /** Lit from the side, like a model of the land. */
  relief: boolean;
  params: FractalParams;
}

export const MIN_ZOOM = 0.25;
/** Past this, neighbouring pixels round to the same double-precision number. */
export const MAX_ZOOM = 1e12;
/** For the fractals that have an exact way to draw them. Exact positions have digits up to here. */
export const DEEP_MAX_ZOOM = 1e100;
/** From here on, those are drawn the exact way. */
export const DEEP_FROM = 1e10;
export const MIN_ITERATIONS = 20;
const MAX_ITERATIONS = 5000;
/** How far from the origin the centre may go, for most fractals. */
export const REACH = 4;
/** Step limits, for fractals without `steps:` in contents/. */
const STEPS = { start: 250, perDoubling: 90 };

const isDeepKind = (kind: FractalKind) => kind === "mandelbrot" || kind === "julia";

export function maxZoomFor(kind: FractalKind): number {
  return isDeepKind(kind) ? DEEP_MAX_ZOOM : MAX_ZOOM;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function infoFor(kind: FractalKind): FractalInfo {
  return kind === "own" ? OWN : (findFractal(kind) ?? FRACTALS[0]);
}

export function homeView(kind: FractalKind, paletteId = DEFAULT_PALETTE.id): ViewState {
  const { home, params } = infoFor(kind);
  return { kind, x: fixed(home.x), y: fixed(home.y), zoom: 1, iterations: null, paletteId, relief: false, params };
}

/** A place of a fractal, in the colours it names unless others are given. */
export function placeView(kind: FractalKind, place: Pick<Place, "x" | "y" | "zoom" | "params" | "paletteId">, paletteId = place.paletteId): ViewState {
  const home = homeView(kind, paletteId);
  return { ...home, x: fixed(place.x), y: fixed(place.y), zoom: place.zoom, params: { ...home.params, ...place.params } };
}

/** The Julia set whose constant is a point of the Mandelbrot set. */
export function juliaOf(x: number, y: number, { paletteId, relief }: Pick<ViewState, "paletteId" | "relief">): ViewState {
  const home = homeView("julia", paletteId);
  const constant = (value: number) => Number(Math.max(-2, Math.min(2, value)).toFixed(6));
  return { ...home, relief, params: { ...home.params, juliaRe: constant(x), juliaIm: constant(y) } };
}

export function autoIterations(kind: FractalKind, zoom: number): number {
  const { levels, steps } = infoFor(kind);
  const doublings = Math.log2(zoom);
  if (levels) return clamp(Math.round(levels.start + levels.perDoubling * doublings), 1, levels.max);
  const { start, perDoubling } = { ...STEPS, ...steps };
  // Tiny copies of the set turn slowly. The exact way skips most steps, so more of them cost little.
  const slow = kind === "mandelbrot" ? clamp(Math.log10(zoom / DEEP_FROM) / 20, 0, 1) : 0;
  return Math.round(start + perDoubling * Math.max(0, doublings) * (1 + 3 * slow));
}

/** The smallest and largest step limit, or number of levels, that can be set by hand. */
export function iterationRange(kind: FractalKind, zoom: number): { min: number; max: number } {
  const { levels } = infoFor(kind);
  if (levels) return { min: 1, max: levels.max };
  // Deep places need more steps, so the range grows with them.
  return { min: MIN_ITERATIONS, max: Math.max(MAX_ITERATIONS, Math.ceil(autoIterations(kind, zoom) / 5000) * 10000) };
}

export function iterationsFor(view: ViewState): number {
  return view.iterations ?? autoIterations(view.kind, view.zoom);
}

/** Size of one pixel on the plane, so that zoom 1 shows the whole home area. */
export function pixelSizeFor(
  view: Pick<ViewState, "kind" | "zoom">,
  width: number,
  height: number,
): number {
  const { home } = infoFor(view.kind);
  return Math.max(home.width / width, home.height / height) / view.zoom;
}

/** What the workers need to know of a view's place. */
export function placeFor({ kind, x, y, zoom, params }: ViewState): { centerX: number; centerY: number; exact?: DeepRequest } {
  const centre = { centerX: toNumber(x), centerY: toNumber(y) };
  if (!isDeepKind(kind) || zoom < DEEP_FROM) return centre;
  const constant = kind === "julia" ? { x: fixed(params.juliaRe), y: fixed(params.juliaIm) } : undefined;
  return { ...centre, exact: { x, y, constant } };
}

export function clampFixed(value: Fixed, reach: number): Fixed {
  const limit = fixed(reach);
  return value > limit ? limit : value < -limit ? -limit : value;
}

/** Moves the centre by a distance on the plane. */
export function shift(view: ViewState, dx: number, dy: number): ViewState {
  return clampView({ ...view, x: view.x + fixed(dx), y: view.y + fixed(dy) });
}

export function clampView(view: ViewState): ViewState {
  const { reach = REACH } = infoFor(view.kind);
  return {
    ...view,
    x: clampFixed(view.x, reach),
    y: clampFixed(view.y, reach),
    zoom: clamp(view.zoom, MIN_ZOOM, maxZoomFor(view.kind)),
  };
}

/** Zooms by `factor`, keeping the point at (offsetX, offsetY) from the centre still. */
export function zoomAt(
  view: ViewState,
  factor: number,
  offsetX: number,
  offsetY: number,
): ViewState {
  const zoom = clamp(view.zoom * factor, MIN_ZOOM, maxZoomFor(view.kind));
  const keep = 1 - view.zoom / zoom;
  return shift({ ...view, zoom }, offsetX * keep, offsetY * keep);
}
