"use client";

import { useRef, useState } from "react";
import type { Point } from "@/components/chart/moves";
import { followPoint, hasPath } from "@/lib/fractals/path";
import { fixed, toNumber, type Fixed } from "@/lib/fixed";
import { DEEP_FROM, iterationsFor, pixelSizeFor, type ViewState } from "@/lib/view";
import { usePointSound } from "./usePointSound";

/** A press that moves less than this is a click. */
const CLICK_PIXELS = 5;

/** What to show of a point of the chart. */
export type Probing = "julia" | "path";

interface Place { x: Fixed; y: Fixed }

const pathOf = (view: ViewState, { x, y }: Place) => followPoint(view.kind, toNumber(x), toNumber(y), view.params, iterationsFor(view));

function placeUnder(view: ViewState, event: React.MouseEvent<HTMLCanvasElement>): Place {
  const box = event.currentTarget.getBoundingClientRect();
  const pixel = pixelSizeFor(view, box.width, box.height);
  return {
    x: view.x + fixed((event.clientX - box.left - box.width / 2) * pixel),
    y: view.y - fixed((event.clientY - box.top - box.height / 2) * pixel),
  };
}

/** A point of the chart that follows the mouse until a click holds it. Shows its Julia set, or its path. */
export function useFollowedPoint(view: ViewState) {
  const [probing, setProbing] = useState<Probing | null>(null);
  /** Null for the centre. */
  const [probe, setProbe] = useState<(Place & { held: boolean }) | null>(null);
  const pressed = useRef<Point>({ x: 0, y: 0 });
  const previewing = probing === "julia" && view.kind === "mandelbrot";
  const pathing = probing === "path" && hasPath(view.kind) && view.zoom < DEEP_FROM;
  const sound = usePointSound(pathing);
  const place: Place = probe ?? view;

  return {
    probing,
    previewing,
    path: pathing ? pathOf(view, place) : null,
    place,
    held: probe?.held ?? false,
    sound,
    choose(next: Probing | null) {
      setProbing(next);
      setProbe(null);
    },
    onPress(event: React.PointerEvent<HTMLCanvasElement>) {
      if (event.button === 0) pressed.current = { x: event.clientX, y: event.clientY };
    },
    onHover(event: React.PointerEvent<HTMLCanvasElement>) {
      if ((previewing || pathing) && !probe?.held && event.pointerType === "mouse") setProbe({ ...placeUnder(view, event), held: false });
    },
    /** A click holds the point, or lets go of it. */
    onClick(event: React.MouseEvent<HTMLCanvasElement>) {
      if (!previewing && !pathing) return;
      if (Math.hypot(event.clientX - pressed.current.x, event.clientY - pressed.current.y) > CLICK_PIXELS) return;
      const touch = (event.nativeEvent as PointerEvent).pointerType === "touch";
      const next = placeUnder(view, event);
      const held = touch || !probe?.held;
      setProbe({ ...next, held });
      if (!pathing || !sound.on) return;
      if (held) sound.play(pathOf(view, next));
      else sound.stop();
    },
  };
}
export type FollowedPoint = ReturnType<typeof useFollowedPoint>;
