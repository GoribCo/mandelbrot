/** The explorer's view and its address-bar form. No React, no DOM. */
import { FRACTALS, OWN, findFractal, type FractalInfo } from "../config/fractals.ts";
import type { DeepRequest } from "./deep.ts";
import { fixed, formatFixed, parseFixed, toNumber, type Fixed } from "./fixed.ts";
import type { FractalKind, FractalParams } from "./formulas.ts";
import { isProblem, readRule } from "./ownFormula.ts";
import { DEFAULT_PALETTE, findPalette } from "./palettes.ts";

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
const REACH = 4;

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
  const doublings = Math.max(0, Math.log2(zoom));
  // Tiny copies of the set turn slowly. The exact way skips most steps, so more of them cost little.
  const slow = kind === "mandelbrot" ? clamp(Math.log10(zoom / DEEP_FROM) / 20, 0, 1) : 0;
  return Math.round(base + 90 * doublings * (1 + 3 * slow));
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

function clampFixed(value: Fixed, reach: number): Fixed {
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

/** Drops digits too small to see, so that links stay short. */
function coordinate(value: Fixed, zoom: number): string {
  const text = formatFixed(value, Math.max(4, Math.ceil(Math.log10(zoom)) + 5));
  return text.replace(/\.?0+$/, "").replace(/^-0$/, "0") || "0";
}

/** `pinColours` names the default colours too, for links that must look the same to people who prefer others. */
export function serialiseView(view: ViewState, pinColours = false): string {
  const info = infoFor(view.kind);
  const query = new URLSearchParams();
  query.set("f", view.kind);
  query.set("x", coordinate(view.x, view.zoom));
  query.set("y", coordinate(view.y, view.zoom));
  query.set("z", String(Number(view.zoom.toPrecision(5))));
  if (view.kind === "own") query.set("q", view.params.rule);
  if (info.constant || (view.kind === "own" && view.params.fixed)) {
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
  if (view.relief) query.set("r", "1");
  return query.toString();
}

/** Reads a view from the address bar. Anything missing or invalid gets its default. */
export function parseView(query: { get(name: string): string | null }, defaultPalette: string = DEFAULT_PALETTE.id): ViewState {
  const number = (name: string, fallback: number, min: number, max: number) => {
    const text = query.get(name);
    const value = text === null || text.trim() === "" ? NaN : Number(text);
    return Number.isFinite(value) ? clamp(value, min, max) : fallback;
  };
  const position = (name: string, fallback: Fixed, reach: number) =>
    clampFixed(parseFixed(query.get(name) ?? "") ?? fallback, reach);
  const kind = query.get("f") === "own" ? "own" : (findFractal(query.get("f")) ?? FRACTALS[0]).slug;
  const home = homeView(kind, findPalette(query.get("p") ?? defaultPalette).id);
  const { power, sequences, reach = REACH, constantReach = 2 } = infoFor(kind);
  const rule = query.get("q")?.trim() ?? "";
  const zoom = number("z", home.zoom, MIN_ZOOM, maxZoomFor(kind));
  const range = iterationRange(kind, zoom);
  const iterations = number("i", NaN, range.min, range.max);
  return {
    ...home,
    x: position("x", home.x, reach),
    y: position("y", home.y, reach),
    zoom,
    iterations: Number.isNaN(iterations) ? null : Math.round(iterations),
    relief: query.get("r") === "1",
    params: {
      juliaRe: number("cr", home.params.juliaRe, -constantReach, constantReach),
      juliaIm: number("ci", home.params.juliaIm, -constantReach, constantReach),
      phoenixC: number("pc", home.params.phoenixC, -2, 2),
      phoenixP: number("pp", home.params.phoenixP, -1, 1),
      power: power
        ? Math.round(number("n", home.params.power, power.min, power.max))
        : home.params.power,
      sequence: sequences?.find((sequence) => sequence === query.get("s")) ?? home.params.sequence,
      rule: kind === "own" && !isProblem(readRule(rule)) ? rule : home.params.rule,
      fixed: kind === "own" && query.get("cr") !== null,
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
    ? { ...home, x: fixed(place.x), y: fixed(place.y), zoom: place.zoom, params: { ...home.params, ...place.params } }
    : home;
  return `/explorer/?${serialiseView(view)}`;
}
