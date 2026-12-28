"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { MIN_ZOOM, maxZoomFor, parseView, serialiseView, zoomAt } from "@/lib/view";
import { MapRenderer, type RenderStatus } from "./MapRenderer";
import { followSize, keyMove, resetPlace, usePointers, wheelFactor, zoomAround } from "./moves";
import styles from "./EmbeddedChart.module.css";

/** Other parts of the page around it need the processor too. */
const WORKERS = 4;

/**
 * A live chart inside a page of another website. That page must still scroll when the mouse or a
 * finger happens to be over the chart, so the wheel and touches only count after a click or tap on it.
 */
export function EmbeddedChart({ explorer, names, text }: {
  /** Full address of the explorer. */
  explorer: string;
  names: Record<string, string>;
  text: { zoomIn: string; zoomOut: string; showAll: string; chartOf: string; failed: string; hint: string; open: string };
}) {
  const query = useSearchParams();
  const [view, setView] = useState(() => parseView(query));
  const [status, setStatus] = useState<RenderStatus>("drawing");
  const [active, setActive] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<MapRenderer | null>(null);
  const pointers = usePointers();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const renderer = new MapRenderer(canvas, setStatus, WORKERS);
    rendererRef.current = renderer;
    const observer = followSize(canvas, renderer);
    // A click elsewhere on the page around it.
    const rest = () => setActive(false);
    window.addEventListener("blur", rest);
    return () => {
      window.removeEventListener("blur", rest);
      observer.disconnect();
      renderer.dispose();
      rendererRef.current = null;
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !active) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const at = { x: event.clientX, y: event.clientY };
      const box = canvas.getBoundingClientRect();
      setView((current) => zoomAround(current, wheelFactor(event), at, box));
    };
    canvas.addEventListener("wheel", onWheel, { passive: false });
    return () => canvas.removeEventListener("wheel", onWheel);
  }, [active]);

  useEffect(() => {
    rendererRef.current?.show(view);
  }, [view]);

  return (
    <div className={styles.chart}>
      <canvas
        ref={canvasRef}
        tabIndex={0}
        role="application"
        aria-label={text.chartOf.replace("{name}", names[view.kind])}
        data-active={active}
        onPointerDown={(event) => {
          if (event.button === 0 && (active || event.pointerType === "mouse")) pointers.down(event);
        }}
        onPointerMove={(event) => {
          const drag = pointers.drag(event);
          if (drag) setView(drag);
        }}
        onPointerUp={(event) => pointers.up(event)}
        onPointerCancel={(event) => pointers.up(event)}
        onClick={() => setActive(true)}
        onDoubleClick={(event) => {
          const at = { x: event.clientX, y: event.clientY };
          const box = event.currentTarget.getBoundingClientRect();
          setView((current) => zoomAround(current, 2.5, at, box));
        }}
        onKeyDown={(event) => {
          if (event.ctrlKey || event.metaKey || event.altKey) return;
          const move = keyMove(event.key, event.currentTarget.getBoundingClientRect());
          if (!move) return;
          event.preventDefault();
          setView(move);
        }}
      />
      {status === "failed" ? <p role="alert" className={styles.hint}>{text.failed}</p> : !active && <p className={styles.hint}>{text.hint}</p>}
      <div className={styles.buttons}>
        <button type="button" aria-label={text.zoomOut} title={text.zoomOut} disabled={view.zoom <= MIN_ZOOM}
          onClick={() => setView((current) => zoomAt(current, 0.5, 0, 0))}>−</button>
        <button type="button" aria-label={text.zoomIn} title={text.zoomIn} disabled={view.zoom >= maxZoomFor(view.kind)}
          onClick={() => setView((current) => zoomAt(current, 2, 0, 0))}>+</button>
        <button type="button" onClick={() => setView(resetPlace)}>{text.showAll}</button>
      </div>
      <a href={`${explorer}?${serialiseView(view, true)}`} target="_blank" rel="noopener" className={styles.open}>{text.open}</a>
    </div>
  );
}
