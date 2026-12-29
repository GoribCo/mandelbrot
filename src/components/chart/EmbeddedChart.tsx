"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { MIN_ZOOM, maxZoomFor, zoomAt } from "@/lib/view";
import { parseView, serialiseView } from "@/lib/viewLink";
import type { RenderStatus } from "@/lib/drawing/MapRenderer";
import { resetPlace, useHands, useWheel } from "./moves";
import { useMapRenderer } from "./useMapRenderer";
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
  const rendererRef = useMapRenderer(canvasRef, { workers: WORKERS, onStatus: setStatus });
  const hands = useHands(setView);
  useWheel(canvasRef, setView, { enabled: active });

  useEffect(() => {
    // A click elsewhere on the page around it.
    const rest = () => setActive(false);
    window.addEventListener("blur", rest);
    return () => window.removeEventListener("blur", rest);
  }, []);

  useEffect(() => {
    rendererRef.current?.show(view);
  }, [rendererRef, view]);

  return (
    <div className={styles.chart}>
      <canvas
        ref={canvasRef}
        tabIndex={0}
        role="application"
        aria-label={text.chartOf.replace("{name}", names[view.kind])}
        data-active={active}
        {...hands}
        onPointerDown={(event) => {
          if (active || event.pointerType === "mouse") hands.onPointerDown(event);
        }}
        onClick={() => setActive(true)}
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
