"use client";

import { useEffect, useEffectEvent, useState, type RefObject } from "react";
import { homeView, pixelSizeFor, shift, zoomAt, type ViewState } from "@/lib/view";

/** Moving a chart by hand. Shared by the explorer, the chart on the home page and the one that other websites show. */

/** What a move does to the view. */
export type Change = (view: ViewState) => ViewState;

export interface Point {
  x: number;
  y: number;
}

/** Moves the picture by a number of CSS pixels. */
function panBy(view: ViewState, dx: number, dy: number, box: DOMRect): ViewState {
  const pixel = pixelSizeFor(view, box.width, box.height);
  return shift(view, -dx * pixel, dy * pixel);
}

/** Zooms around a point given in page coordinates. */
function zoomAround(view: ViewState, factor: number, at: Point, box: DOMRect): ViewState {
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
function wheelFactor(event: WheelEvent): number {
  const lines = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16 : 1;
  // Browsers report a trackpad pinch as a wheel with Ctrl held, in smaller steps.
  const speed = event.ctrlKey ? 0.01 : 0.002;
  return Math.exp(Math.max(-1, Math.min(1, -event.deltaY * lines * speed)));
}

/** What a key does to the view, if anything. */
function keyMove(key: string, box: DOMRect): Change | undefined {
  const step = Math.min(box.width, box.height) / 8;
  const actions: Record<string, Change> = {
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
  drag(event: React.PointerEvent<HTMLElement>): Change | null {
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

/** How far a double click zooms. */
const DOUBLE_CLICK = 2.5;

export const hasModifier = (event: React.KeyboardEvent) => event.ctrlKey || event.metaKey || event.altKey;

/** What a canvas needs for being moved by mouse, fingers and keys. `move` gets every change to the view. */
export function useHands(move: (change: Change) => void) {
  const [pointers] = useState(() => new Pointers());
  const onPointerEnd = (event: React.PointerEvent<HTMLElement>) => pointers.up(event);
  return {
    onPointerDown(event: React.PointerEvent<HTMLElement>) {
      if (event.button === 0) pointers.down(event);
    },
    /** Tells whether it was a drag. */
    onPointerMove(event: React.PointerEvent<HTMLElement>): boolean {
      const drag = pointers.drag(event);
      if (drag) move(drag);
      return drag !== null;
    },
    onPointerUp: onPointerEnd,
    onPointerCancel: onPointerEnd,
    onDoubleClick(event: React.MouseEvent<HTMLElement>) {
      const at = { x: event.clientX, y: event.clientY };
      const box = event.currentTarget.getBoundingClientRect();
      move((view) => zoomAround(view, DOUBLE_CLICK, at, box));
    },
    onKeyDown(event: React.KeyboardEvent<HTMLElement>) {
      const box = event.currentTarget.getBoundingClientRect();
      const change = hasModifier(event) || !box.width || !box.height ? undefined : keyMove(event.key, box);
      if (!change) return;
      event.preventDefault();
      move(change);
    },
  };
}

/** Zooms with the wheel. React would listen in a way that cannot keep the page from scrolling. */
export function useWheel(canvasRef: RefObject<HTMLCanvasElement | null>, move: (change: Change) => void, { enabled = true, pinchOnly = false }: {
  enabled?: boolean;
  /** Only a pinch on a trackpad zooms. The wheel scrolls the page, as everywhere else. */
  pinchOnly?: boolean;
} = {}): void {
  const onWheel = useEffectEvent((event: WheelEvent) => {
    if (pinchOnly && !event.ctrlKey) return;
    event.preventDefault();
    const factor = wheelFactor(event);
    const at = { x: event.clientX, y: event.clientY };
    const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
    if (box.width && box.height) move((view) => zoomAround(view, factor, at, box));
  });
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !enabled) return;
    const listen = (event: WheelEvent) => onWheel(event);
    canvas.addEventListener("wheel", listen, { passive: false });
    return () => canvas.removeEventListener("wheel", listen);
  }, [canvasRef, enabled]);
}
