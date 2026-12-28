/** The explorer's view and its address-bar form. No React, no DOM. */
import { FRACTALS, findFractal, type FractalInfo } from "../config/fractals.ts";
import type { FractalKind, FractalParams } from "./formulas.ts";
import { DEFAULT_PALETTE, findPalette } from "./palettes.ts";

export interface ViewState {
  kind: FractalKind;
  x: number;
  y: number;
  zoom: number;
  /** null picks a limit from the zoom. */
  iterations: number | null;
  paletteId: string;
  params: FractalParams;
}

export const MIN_ZOOM = 0.25;
/** Past this, neighbouring pixels round to the same double-precision number. */
export const MAX_ZOOM = 1e12;
export const MIN_ITERATIONS = 20;
export const MAX_ITERATIONS = 5000;
/** How far from the origin the centre may go, for most fractals. */
const REACH = 4;

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function infoFor(kind: FractalKind): FractalInfo {
  return findFractal(kind) ?? FRACTALS[0];
}

export function homeView(kind: FractalKind, paletteId = DEFAULT_PALETTE.id): ViewState {
  const { home, params } = infoFor(kind);
  return { kind, x: home.x, y: home.y, zoom: 1, iterations: null, paletteId, params };
}

export function autoIterations(kind: FractalKind, zoom: number): number {
  const { levels } = infoFor(kind);
  if (levels) {
    return clamp(Math.round(levels.start + levels.perDoubling * Math.log2(zoom)), 1, levels.max);
  }
  if (kind === "newton") return 80;
  // An average over this many steps, so more of them only makes it steadier.
  if (kind === "lyapunov") return 600;
  // Many Julia sets have no interior, and a low limit would show false land in them.
  const base = kind === "julia" ? 1000 : kind === "sine-julia" ? 500 : 250;
  return Math.round(base + 90 * Math.max(0, Math.log2(zoom)));
}

/** The smallest and largest step limit, or number of levels, that can be set by hand. */
export function iterationRange(kind: FractalKind): { min: number; max: number } {
  const { levels } = infoFor(kind);
  return levels ? { min: 1, max: levels.max } : { min: MIN_ITERATIONS, max: MAX_ITERATIONS };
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

export function clampView(view: ViewState): ViewState {
  const { reach = REACH } = infoFor(view.kind);
  return {
    ...view,
    x: clamp(view.x, -reach, reach),
    y: clamp(view.y, -reach, reach),
    zoom: clamp(view.zoom, MIN_ZOOM, MAX_ZOOM),
  };
}

/** Zooms by `factor`, keeping the point at (offsetX, offsetY) from the centre still. */
export function zoomAt(
  view: ViewState,
  factor: number,
  offsetX: number,
  offsetY: number,
): ViewState {
  const zoom = clamp(view.zoom * factor, MIN_ZOOM, MAX_ZOOM);
  const keep = 1 - view.zoom / zoom;
  return clampView({ ...view, zoom, x: view.x + offsetX * keep, y: view.y + offsetY * keep });
}

/** Drops digits too small to see, so that links stay short. */
function coordinate(value: number, zoom: number): string {
  const decimals = clamp(Math.ceil(Math.log10(zoom)) + 5, 4, 18);
  return String(Number(value.toFixed(decimals)));
}

/** `pinColours` names the default colours too, for links that must look the same to people who prefer others. */
export function serialiseView(view: ViewState, pinColours = false): string {
  const info = infoFor(view.kind);
  const query = new URLSearchParams();
  query.set("f", view.kind);
  query.set("x", coordinate(view.x, view.zoom));
  query.set("y", coordinate(view.y, view.zoom));
  query.set("z", String(Number(view.zoom.toPrecision(5))));
  if (info.constant) {
    query.set("cr", String(view.params.juliaRe));
    query.set("ci", String(view.params.juliaIm));
  }
  if (view.kind === "phoenix") {
    query.set("pc", String(view.params.phoenixC));
    query.set("pp", String(view.params.phoenixP));
  }
  if (info.power) query.set("n", String(view.params.power));
  if (info.sequences) query.set("s", view.params.sequence);
  if (view.iterations !== null) query.set("i", String(view.iterations));
  if (pinColours || view.paletteId !== DEFAULT_PALETTE.id) query.set("p", view.paletteId);
  return query.toString();
}

/** Reads a view from the address bar. Anything missing or invalid gets its default. */
export function parseView(query: { get(name: string): string | null }, defaultPalette: string = DEFAULT_PALETTE.id): ViewState {
  const number = (name: string, fallback: number, min: number, max: number) => {
    const text = query.get(name);
    const value = text === null || text.trim() === "" ? NaN : Number(text);
    return Number.isFinite(value) ? clamp(value, min, max) : fallback;
  };
  const kind = (findFractal(query.get("f")) ?? FRACTALS[0]).slug;
  const home = homeView(kind, findPalette(query.get("p") ?? defaultPalette).id);
  const { power, sequences, reach = REACH } = infoFor(kind);
  const range = iterationRange(kind);
  const iterations = number("i", NaN, range.min, range.max);
  return {
    ...home,
    x: number("x", home.x, -reach, reach),
    y: number("y", home.y, -reach, reach),
    zoom: number("z", home.zoom, MIN_ZOOM, MAX_ZOOM),
    iterations: Number.isNaN(iterations) ? null : Math.round(iterations),
    params: {
      juliaRe: number("cr", home.params.juliaRe, -2, 2),
      juliaIm: number("ci", home.params.juliaIm, -2, 2),
      phoenixC: number("pc", home.params.phoenixC, -2, 2),
      phoenixP: number("pp", home.params.phoenixP, -1, 1),
      power: power
        ? Math.round(number("n", home.params.power, power.min, power.max))
        : home.params.power,
      sequence: sequences?.find((sequence) => sequence === query.get("s")) ?? home.params.sequence,
    },
  };
}

/** Link to a place in the explorer, without the base path. */
export function explorerHref(
  kind: FractalKind,
  place?: { x: number; y: number; zoom: number; params?: Partial<FractalParams>; paletteId?: string },
): string {
  const home = homeView(kind, place?.paletteId);
  const view = place
    ? { ...home, x: place.x, y: place.y, zoom: place.zoom, params: { ...home.params, ...place.params } }
    : home;
  return `/explorer/?${serialiseView(view)}`;
}
