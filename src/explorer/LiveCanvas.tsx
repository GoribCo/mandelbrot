"use client";

import { useEffect, useRef, useState } from "react";
import { FRACTALS } from "@/config/fractals";
import { fixed } from "@/lib/fixed";
import { planFlight } from "@/lib/flight";
import type { FractalKind } from "@/lib/formulas";
import { DEFAULT_PALETTE } from "@/lib/palettes";
import { readPreference, usePreference } from "@/lib/preferences";
import { randomSpot, spotView } from "@/lib/randomPlace";
import { MIN_ZOOM, clampView, homeView, maxZoomFor, pixelSizeFor, serialiseView, shift, zoomAt, type ViewState } from "@/lib/view";
import styles from "@/components/LiveChart.module.css";
import { MapRenderer, type RenderStatus } from "./MapRenderer";
import { followSize, keyMove, usePointers, wheelFactor, zoomAround } from "./moves";

/** The rest of the page needs the processor too. */
const WORKERS = 4;
const SPOT_DELAY_MS = 200;

/** Another place for every visit. */
export function startView() {
  const spot = randomSpot();
  const view = spotView(spot, readPreference("colours"));
  return { spot, view, query: `?${serialiseView(view)}` };
}

export interface LiveCanvasProps {
  kind: FractalKind;
  /** What to show at first, if not the whole fractal. */
  start?: ViewState;
  words: { chart: string; zoomIn: string; zoomOut: string };
  /** One more sets off for another place. */
  trips: number;
  /** The explorer's address settings for what is on show, once somebody has moved it. */
  onSpot?: (query: string) => void;
}

/** The size of the chart, and where on it the middle of the fractal goes. */
interface Room { width: number; height: number; x: number; y: number }

/** From the middle of the chart to the middle of the fractal, on the plane. */
const offset = (view: Pick<ViewState, "kind" | "zoom">, { width, height, x, y }: Room) => {
  const pixel = pixelSizeFor(view, width, height);
  return { dx: (x - 0.5) * width * pixel, dy: (0.5 - y) * height * pixel };
};
/** Moves a view so that its centre is where the middle of the fractal goes, or back. */
function settle(view: ViewState, room: Room, back = false): ViewState {
  const { dx, dy } = offset(view, room);
  return back ? shift(view, dx, dy) : shift(view, -dx, -dy);
}

export function LiveCanvas({ kind, start, words, trips, onSpot }: LiveCanvasProps) {
  const paletteId = usePreference("colours") || start?.paletteId || DEFAULT_PALETTE.id;
  const [room, setRoom] = useState<Room | null>(null);
  /** Null until somebody moves the chart, which shows the whole fractal, or the start, at any size. */
  const [moved, setMoved] = useState<ViewState | null>(null);
  const [status, setStatus] = useState<RenderStatus>("drawing");
  /** The picture of the page stays until the same chart is drawn. A start looks different anyway, so it shows while it is drawn. */
  const [drawn, setDrawn] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const renderer = useRef<MapRenderer | null>(null);
  const flight = useRef(0);
  const seenTrips = useRef(trips);
  const lastPlace = useRef(-1);
  const pointers = usePointers();
  if (status === "done" && !drawn) setDrawn(true);

  const [usual, setUsual] = useState<{ room: Room; kind: FractalKind; view: ViewState } | null>(null);
  if (room && (usual?.room !== room || usual.kind !== kind)) setUsual({ room, kind, view: settle(start ?? homeView(kind), room) });
  const at = moved ?? usual?.view;
  const x = at?.x, y = at?.y, zoom = at?.zoom, params = at?.params;

  const latest = useRef<ViewState | null>(null);
  useEffect(() => {
    if (x === undefined || y === undefined || !zoom || !params) return;
    const view = { ...homeView(kind, paletteId), x, y, zoom, params };
    latest.current = view;
    renderer.current?.show(view);
  }, [kind, paletteId, x, y, zoom, params]);

  /** Any move by hand ends a flight. */
  const move = (change: (view: ViewState) => ViewState) => {
    cancelAnimationFrame(flight.current);
    setMoved((current) => {
      const from = current ?? latest.current;
      return from && clampView(change(from));
    });
  };
  const zoomBy = (factor: number) => move((view) => {
    const { dx, dy } = room ? offset(view, room) : { dx: 0, dy: 0 };
    return zoomAt(view, factor, dx, dy);
  });

  useEffect(() => {
    const target = canvas.current;
    if (!target) return;
    const own = new MapRenderer(target, setStatus, WORKERS);
    renderer.current = own;
    const observer = followSize(target, own, ({ width, height }) => {
      const style = getComputedStyle(target);
      setRoom({ width, height, x: Number(style.getPropertyValue("--x")), y: Number(style.getPropertyValue("--y")) });
    });
    // Only a pinch on a trackpad zooms. The wheel scrolls the page, as everywhere else.
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey) return;
      event.preventDefault();
      const box = target.getBoundingClientRect();
      cancelAnimationFrame(flight.current);
      setMoved((current) => {
        const from = current ?? latest.current;
        return from && zoomAround(from, wheelFactor(event), { x: event.clientX, y: event.clientY }, box);
      });
    };
    target.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      cancelAnimationFrame(flight.current);
      target.removeEventListener("wheel", onWheel);
      observer.disconnect();
      own.dispose();
      renderer.current = null;
    };
  }, []);

  useEffect(() => {
    const from = latest.current;
    if (trips === seenTrips.current || !room || !from) return;
    seenTrips.current = trips;
    const { places } = FRACTALS.find(({ slug }) => slug === kind)!;
    const next = (lastPlace.current + 1 + Math.floor(Math.random() * (places.length - 1))) % places.length;
    lastPlace.current = next;
    const place = places[next];
    const home = homeView(kind, from.paletteId);
    const to = settle({ ...home, x: fixed(place.x), y: fixed(place.y), zoom: place.zoom, params: { ...home.params, ...place.params } }, room);
    cancelAnimationFrame(flight.current);
    const plan = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? null : planFlight(from, to);
    let began: number | undefined;
    const step = (now: number) => {
      began ??= now;
      const t = plan ? Math.min(1, (now - began) / plan.ms) : 1;
      setMoved(plan ? plan.at(t) : to);
      if (t < 1) flight.current = requestAnimationFrame(step);
    };
    flight.current = requestAnimationFrame(step);
  }, [trips, room, kind]);

  useEffect(() => {
    if (!moved || !room || !onSpot) return;
    const timer = setTimeout(() => onSpot(`?${serialiseView(settle({ ...moved, paletteId }, room, true))}`), SPOT_DELAY_MS);
    return () => clearTimeout(timer);
  }, [moved, room, paletteId, onSpot]);

  const shown = zoom ?? 1;
  return (
    <>
      <canvas ref={canvas} data-drawn={drawn || (start !== undefined && status !== "failed")} tabIndex={0} role="application" aria-label={words.chart}
        onPointerDown={(event) => {
          if (event.button === 0) pointers.down(event);
        }}
        onPointerMove={(event) => {
          const drag = pointers.drag(event);
          if (drag) move(drag);
        }}
        onPointerUp={(event) => pointers.up(event)}
        onPointerCancel={(event) => pointers.up(event)}
        onDoubleClick={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          const point = { x: event.clientX, y: event.clientY };
          move((view) => zoomAround(view, 2.5, point, box));
        }}
        onKeyDown={(event) => {
          if (event.ctrlKey || event.metaKey || event.altKey) return;
          if (event.key === "0") {
            event.preventDefault();
            cancelAnimationFrame(flight.current);
            return setMoved(start && room ? settle(homeView(kind), room) : null);
          }
          const change = keyMove(event.key, event.currentTarget.getBoundingClientRect());
          if (!change) return;
          event.preventDefault();
          move(change);
        }} />
      <div className={styles.zoom}>
        <button type="button" aria-label={words.zoomIn} title={words.zoomIn} disabled={shown >= maxZoomFor(kind)} onClick={() => zoomBy(2)}>+</button>
        <button type="button" aria-label={words.zoomOut} title={words.zoomOut} disabled={shown <= MIN_ZOOM} onClick={() => zoomBy(0.5)}>−</button>
      </div>
    </>
  );
}
