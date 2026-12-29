/** What a saved picture shows: a view, moved, zoomed and turned inside a frame. No React, no DOM. */
import { toNumber } from "./fixed.ts";
import { turnOf } from "../fractals/render.ts";
import { pixelSizeFor, shift, zoomAt, type ViewState } from "./view.ts";

export interface Size {
  width: number;
  height: number;
}

export interface Framing {
  view: ViewState;
  /** Degrees that the picture is turned clockwise. */
  angle: number;
  /** The frame lies on its side with the picture, so the chart's width fits into its height. */
  turned: boolean;
}

/** Fingers or a mouse on the frame. Distances are in pixels from its middle, to the right and down. */
export interface Grip {
  x: number;
  y: number;
  /** Distance between two fingers, or 1. */
  spread: number;
  /** Direction from one finger to the other, in degrees clockwise. */
  angle: number;
}

/** Size of a pixel in a frame that, at first, holds everything on a chart of `shown` pixels. */
export function pixelSizeIn({ view, turned }: Pick<Framing, "view" | "turned">, size: Size, shown: Size): number {
  const [width, height] = turned ? [size.height, size.width] : [size.width, size.height];
  const seen = pixelSizeFor(view, shown.width, shown.height);
  return Math.max((seen * shown.width) / width, (seen * shown.height) / height);
}

/** Between -180 and 180, for a slider. */
export function plainAngle(angle: number): number {
  const rest = ((angle % 360) + 360) % 360;
  return rest > 180 ? rest - 360 : rest;
}

/** Degrees from a quarter turn within which a slider stops there. */
const CATCH = 3;

/** Lets a slider stop at quarter turns easily. Single steps, as with arrow keys, still reach every angle. */
export function catchAngle(from: number, to: number): number {
  const quarter = Math.round(to / 90) * 90;
  return Math.abs(to - from) > 1 && Math.abs(to - quarter) <= CATCH ? quarter : to;
}

/** Where a distance in the frame, right and down, leads on the plane. */
function onPlane(angle: number, x: number, y: number): [number, number] {
  const [cos, sin] = turnOf(angle);
  return [x * cos + y * sin, x * sin - y * cos];
}

/** Moves, zooms and turns the picture so that what was under `from` is under `to`. */
export function drag(framing: Framing, pixelSize: number, from: Grip, to: Grip): Framing {
  const view = zoomAt(framing.view, to.spread / from.spread, 0, 0);
  const angle = framing.angle + to.angle - from.angle;
  // The zoom has limits, so this can be less than the fingers moved.
  const newSize = (pixelSize * framing.view.zoom) / view.zoom;
  const [ax, ay] = onPlane(framing.angle, from.x * pixelSize, from.y * pixelSize);
  const [bx, by] = onPlane(angle, to.x * newSize, to.y * newSize);
  return { ...framing, view: shift(view, ax - bx, ay - by), angle };
}

/** Where a picture drawn earlier belongs now, while a new one is on its way: pixels right and down, size, and degrees clockwise. */
export function placeOf(drawn: Framing, drawnSize: number, now: Framing, pixelSize: number): { x: number; y: number; scale: number; angle: number } {
  const [cos, sin] = turnOf(now.angle);
  const dx = toNumber(drawn.view.x - now.view.x) / pixelSize;
  const dy = toNumber(drawn.view.y - now.view.y) / pixelSize;
  return { x: dx * cos + dy * sin, y: dx * sin - dy * cos, scale: drawnSize / pixelSize, angle: now.angle - drawn.angle };
}
