"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChartFrame } from "@/components/ChartFrame";
import { clampView, homeView, infoFor, parseView, pixelSizeFor, serialiseView, zoomAt, type ViewState } from "@/lib/view";
import type { ExplorerText } from "@/i18n";
import { onPreferenceChange, readPreference } from "@/lib/preferences";
import { DEFAULT_PALETTE } from "@/lib/palettes";
import { Controls } from "./Controls";
import { MapRenderer, type RenderStatus } from "./MapRenderer";
import styles from "./Explorer.module.css";

const URL_DELAY_MS = 250;

interface Point {
  x: number;
  y: number;
}

/** Moves the picture by a number of CSS pixels. */
function panBy(view: ViewState, dx: number, dy: number, box: DOMRect): ViewState {
  const pixel = pixelSizeFor(view, box.width, box.height);
  return clampView({ ...view, x: view.x - dx * pixel, y: view.y + dy * pixel });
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

/** The colours chosen in the site's settings, for addresses that name none. */
const preferredColours = () => readPreference("colours") || DEFAULT_PALETTE.id;

export function Explorer({ text, numbers }: { text: ExplorerText; numbers: string }) {
  const searchParams = useSearchParams();
  const query = searchParams.toString();
  const [view, setView] = useState(() => parseView(searchParams, preferredColours()));
  const [seenQuery, setSeenQuery] = useState(query);
  const [writtenQuery, setWrittenQuery] = useState(query);
  const [size, setSize] = useState({ width: 4, height: 3 });
  const [status, setStatus] = useState<RenderStatus>("drawing");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<MapRenderer | null>(null);
  const pointers = useRef(new Map<number, Point>());

  // A link on this page changed the address. Ignore changes this component made.
  if (query !== seenQuery) {
    setSeenQuery(query);
    if (query !== writtenQuery) {
      setWrittenQuery(query);
      setView(parseView(searchParams, preferredColours()));
    }
  }

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const renderer = new MapRenderer(canvas, setStatus);
    rendererRef.current = renderer;
    const observer = new ResizeObserver(() => {
      const { width, height } = canvas.getBoundingClientRect();
      const density = Math.min(2, window.devicePixelRatio || 1);
      setSize({ width, height });
      renderer.resize(Math.round(width * density), Math.round(height * density));
    });
    observer.observe(canvas);
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const lines = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16 : 1;
      // Browsers report a trackpad pinch as a wheel with Ctrl held, in smaller steps.
      const speed = event.ctrlKey ? 0.01 : 0.002;
      const factor = Math.exp(Math.max(-1, Math.min(1, -event.deltaY * lines * speed)));
      const at = { x: event.clientX, y: event.clientY };
      const box = canvas.getBoundingClientRect();
      setView((current) => zoomAround(current, factor, at, box));
    };
    canvas.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      canvas.removeEventListener("wheel", onWheel);
      observer.disconnect();
      renderer.dispose();
      rendererRef.current = null;
    };
  }, []);

  useEffect(() => {
    let last = preferredColours();
    return onPreferenceChange(() => {
      const paletteId = preferredColours();
      if (paletteId === last) return;
      last = paletteId;
      setView((current) => ({ ...current, paletteId }));
    });
  }, []);

  useEffect(() => {
    rendererRef.current?.show(view);
  }, [view]);

  useEffect(() => {
    const timer = setTimeout(() => {
      const next = serialiseView(view, true);
      setWrittenQuery(next);
      window.history.replaceState(null, "", `?${next}`);
    }, URL_DELAY_MS);
    return () => clearTimeout(timer);
  }, [view]);

  function onPointerDown(event: React.PointerEvent<HTMLCanvasElement>) {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
  }

  function onPointerMove(event: React.PointerEvent<HTMLCanvasElement>) {
    const before = pointers.current.get(event.pointerId);
    if (!before) return;
    const now = { x: event.clientX, y: event.clientY };
    const box = event.currentTarget.getBoundingClientRect();
    const other = [...pointers.current].find(([id]) => id !== event.pointerId)?.[1];
    pointers.current.set(event.pointerId, now);
    if (!other) {
      setView((current) => panBy(current, now.x - before.x, now.y - before.y, box));
      return;
    }
    // Two fingers: follow their midpoint and zoom by how far apart they are.
    const spread = (point: Point) => Math.max(10, Math.hypot(point.x - other.x, point.y - other.y));
    const factor = spread(now) / spread(before);
    const middle = { x: (now.x + other.x) / 2, y: (now.y + other.y) / 2 };
    setView((current) =>
      zoomAround(panBy(current, (now.x - before.x) / 2, (now.y - before.y) / 2, box), factor, middle, box),
    );
  }

  function onPointerEnd(event: React.PointerEvent<HTMLCanvasElement>) {
    pointers.current.delete(event.pointerId);
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLCanvasElement>) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const box = event.currentTarget.getBoundingClientRect();
    const step = Math.min(box.width, box.height) / 8;
    const actions: Record<string, (current: ViewState) => ViewState> = {
      ArrowLeft: (current) => panBy(current, step, 0, box),
      ArrowRight: (current) => panBy(current, -step, 0, box),
      ArrowUp: (current) => panBy(current, 0, step, box),
      ArrowDown: (current) => panBy(current, 0, -step, box),
      "+": (current) => zoomAt(current, 1.5, 0, 0),
      "=": (current) => zoomAt(current, 1.5, 0, 0),
      "-": (current) => zoomAt(current, 1 / 1.5, 0, 0),
      "0": resetPlace,
    };
    const action = actions[event.key];
    if (!action) return;
    event.preventDefault();
    setView(action);
  }

  const pixel = pixelSizeFor(view, size.width, size.height);
  const range = {
    left: view.x - (size.width / 2) * pixel,
    right: view.x + (size.width / 2) * pixel,
    bottom: view.y - (size.height / 2) * pixel,
    top: view.y + (size.height / 2) * pixel,
  };

  return (
    <div className={styles.explorer}>
      <ChartFrame
        range={range}
        columns={Math.max(3, size.width / 130)}
        rows={Math.max(3, size.height / 110)}
        realAxes={infoFor(view.kind).realAxes}
        className={styles.chart}
      >
        <canvas
          ref={canvasRef}
          className={styles.canvas}
          tabIndex={0}
          role="application"
          aria-label={text.chartOf.replace("{name}", text.fractals.find(({ slug }) => slug === view.kind)!.full)}
          aria-describedby="map-keys"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
          onDoubleClick={(event) => {
            const at = { x: event.clientX, y: event.clientY };
            const box = event.currentTarget.getBoundingClientRect();
            setView((current) => zoomAround(current, 2.5, at, box));
          }}
          onKeyDown={onKeyDown}
        />
        {status === "failed" && (
          <p className={styles.failure} role="alert">
            {text.failed}
          </p>
        )}
      </ChartFrame>
      <Controls text={text} numbers={numbers} view={view} drawing={status === "drawing"} onChange={setView} onReset={() => setView(resetPlace)} />
    </div>
  );
}

/** Back to the whole fractal, keeping its settings and colours. */
function resetPlace(view: ViewState): ViewState {
  const { x, y, zoom } = homeView(view.kind);
  return { ...view, x, y, zoom };
}
