/** The form of a view in addresses. Links that people have shared depend on it. No React, no DOM. */
import { FRACTALS, findFractal } from "../config/fractals.ts";
import type { FractalKind, FractalParams } from "../fractals/index.ts";
import { isProblem, readRule } from "../fractals/ownFormula.ts";
import { formatFixed, parseFixed, type Fixed } from "./fixed.ts";
import { DEFAULT_PALETTE, findPalette } from "./palettes.ts";
import { numberSettings } from "./settings.ts";
import { MIN_ZOOM, REACH, clamp, clampFixed, homeView, infoFor, iterationRange, maxZoomFor, placeView, type ViewState } from "./view.ts";

type Query = { get(name: string): string | null };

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
  for (const { param, address } of numberSettings(info, view.params)) query.set(address, String(view.params[param]));
  if (info.sequences) query.set("s", view.params.sequence);
  if (view.iterations !== null) query.set("i", String(view.iterations));
  if (pinColours || view.paletteId !== DEFAULT_PALETTE.id) query.set("p", view.paletteId);
  if (view.relief) query.set("r", "1");
  return query.toString();
}

/** Reads a view from the address bar. Anything missing or invalid gets its default. */
export function parseView(query: Query, defaultPalette: string = DEFAULT_PALETTE.id): ViewState {
  const number = (name: string, fallback: number, min: number, max: number) => {
    const text = query.get(name);
    const value = text === null || text.trim() === "" ? NaN : Number(text);
    return Number.isFinite(value) ? clamp(value, min, max) : fallback;
  };
  const position = (name: string, fallback: Fixed, reach: number) =>
    clampFixed(parseFixed(query.get(name) ?? "") ?? fallback, reach);
  const kind = query.get("f") === "own" ? "own" : (findFractal(query.get("f")) ?? FRACTALS[0]).slug;
  const info = infoFor(kind);
  const { sequences, reach = REACH } = info;
  const home = homeView(kind, findPalette(query.get("p") ?? defaultPalette).id);
  const zoom = number("z", home.zoom, MIN_ZOOM, maxZoomFor(kind));
  const range = iterationRange(kind, zoom);
  const iterations = number("i", NaN, range.min, range.max);
  const params = {
    ...home.params,
    ...(kind === "own" && readOwn(query)),
    sequence: sequences?.find((sequence) => sequence === query.get("s")) ?? home.params.sequence,
  };
  for (const { param, address, min, max, step } of numberSettings(info, params)) {
    const value = number(address, home.params[param], min, max);
    params[param] = step === 1 ? Math.round(value) : value;
  }
  return {
    ...home,
    x: position("x", home.x, reach),
    y: position("y", home.y, reach),
    zoom,
    iterations: Number.isNaN(iterations) ? null : Math.round(iterations),
    relief: query.get("r") === "1",
    params,
  };
}

/** Somebody's own formula. One that names no constant takes the point for c. */
function readOwn(query: Query): Partial<FractalParams> {
  const rule = query.get("q")?.trim() ?? "";
  return { fixed: query.get("cr") !== null, ...(!isProblem(readRule(rule)) && { rule }) };
}

/** Link to a place in the explorer, or to the whole fractal, without the base path. */
export function explorerHref(kind: FractalKind, place?: Parameters<typeof placeView>[1]): string {
  return `/explorer/?${serialiseView(place ? placeView(kind, place) : homeView(kind))}`;
}
