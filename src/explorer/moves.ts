"use client";

import { useState } from "react";
import { homeView, pixelSizeFor, shift, zoomAt, type ViewState } from "@/lib/view";
import type { MapRenderer } from "./MapRenderer";

/** Moving a chart by hand. Shared by the explorer and the chart that other websites show. */

export interface Point {
  x: number;
  y: number;
}

/** Moves the picture by a number of CSS pixels. */
export function panBy(view: ViewState, dx: number, dy: number, box: DOMRect): ViewState {
  const pixel = pixelSizeFor(view, box.width, box.height);
  return shift(view, -dx * pixel, dy * pixel);
}

/** Zooms around a point given in page coordinates. */
export function zoomAround(view: ViewState, factor: number, at: Point, box: DOMRect): ViewState {
  const pixel = pixelSizeFor(view, box.width, box.height);
  return zoomAt(
    view,
    factor,
    (at.x - box.left - box.width / 2) * pixel,
    -(at.y - box.top - box.height / 2) * pixel,
  );
}

/** Back to the whole fractal, keeping its settings and colours. */
export function resetPlace(view: ViewState): ViewState {
  const { x, y, zoom } = homeView(view.kind);
  return { ...view, x, y, zoom };
}

/** How far a turn of the wheel zooms. */
export function wheelFactor(event: WheelEvent): number {
  const lines = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16 : 1;
  // Browsers report a trackpad pinch as a wheel with Ctrl held, in smaller steps.
  const speed = event.ctrlKey ? 0.01 : 0.002;
  return Math.exp(Math.max(-1, Math.min(1, -event.deltaY * lines * speed)));
}

/** What a key does to the view, if anything. */
export function keyMove(key: string, box: DOMRect): ((view: ViewState) => ViewState) | undefined {
  const step = Math.min(box.width, box.height) / 8;
  const actions: Record<string, (view: ViewState) => ViewState> = {
    ArrowLeft: (view) => panBy(view, step, 0, box),
    ArrowRight: (view) => panBy(view, -step, 0, box),
    ArrowUp: (view) => panBy(view, 0, step, box),
    ArrowDown: (view) => panBy(view, 0, -step, box),
    "+": (view) => zoomAt(view, 1.5, 0, 0),
    "=": (view) => zoomAt(view, 1.5, 0, 0),
    "-": (view) => zoomAt(view, 1 / 1.5, 0, 0),
    "0": resetPlace,
  };
  return actions[key];
}

/** Fingers and mouse buttons held down on a chart. */
class Pointers {
  private readonly held = new Map<number, Point>();

  down(event: React.PointerEvent<HTMLElement>): void {
    event.currentTarget.setPointerCapture(event.pointerId);
    this.held.set(event.pointerId, { x: event.clientX, y: event.clientY });
  }

  up(event: React.PointerEvent<HTMLElement>): void {
    this.held.delete(event.pointerId);
  }

  /** The move that a held pointer makes, or null if none is held. */
  drag(event: React.PointerEvent<HTMLElement>): ((view: ViewState) => ViewState) | null {
    const before = this.held.get(event.pointerId);
    if (!before) return null;
    const now = { x: event.clientX, y: event.clientY };
    const box = event.currentTarget.getBoundingClientRect();
    const other = [...this.held].find(([id]) => id !== event.pointerId)?.[1];
    this.held.set(event.pointerId, now);
    if (!other) return (view) => panBy(view, now.x - before.x, now.y - before.y, box);
    // Two fingers: follow their midpoint and zoom by how far apart they are.
    const spread = (point: Point) => Math.max(10, Math.hypot(point.x - other.x, point.y - other.y));
    const factor = spread(now) / spread(before);
    const middle = { x: (now.x + other.x) / 2, y: (now.y + other.y) / 2 };
    return (view) => zoomAround(panBy(view, (now.x - before.x) / 2, (now.y - before.y) / 2, box), factor, middle, box);
  }
}

export function usePointers(): Pointers {
  return useState(() => new Pointers())[0];
}

/** Keeps the drawing as sharp as the screen when its canvas changes size. */
export function followSize(canvas: HTMLCanvasElement, renderer: MapRenderer, onSize?: (size: { width: number; height: number }) => void): ResizeObserver {
  const observer = new ResizeObserver(() => {
    const { width, height } = canvas.getBoundingClientRect();
    if (width < 1 || height < 1) return;
    const density = Math.min(2, window.devicePixelRatio || 1);
    onSize?.({ width, height });
    renderer.resize(Math.round(width * density), Math.round(height * density));
  });
  observer.observe(canvas);
  return observer;
}
