"use client";

import { useEffect, useRef } from "react";
import type { ExplorerText } from "@/i18n";
import type { ViewState } from "@/lib/view";
import { juliaOf } from "./Controls";
import { formatConstant } from "./format";
import { MapRenderer } from "./MapRenderer";
import styles from "./Explorer.module.css";

/** A small live picture of the Julia set that belongs to a point of the Mandelbrot set. */
export function JuliaPreview({ text, x, y, paletteId, relief, onOpen }: {
  text: ExplorerText;
  x: number;
  y: number;
  paletteId: string;
  relief: boolean;
  onOpen: (view: ViewState) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<MapRenderer | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // Few workers, as the chart has its own.
    const renderer = new MapRenderer(canvas, () => {}, 2);
    rendererRef.current = renderer;
    const observer = new ResizeObserver(() => {
      const density = Math.min(2, window.devicePixelRatio || 1);
      renderer.resize(Math.round(canvas.clientWidth * density), Math.round(canvas.clientHeight * density));
    });
    observer.observe(canvas);
    return () => {
      observer.disconnect();
      renderer.dispose();
      rendererRef.current = null;
    };
  }, []);

  useEffect(() => {
    rendererRef.current?.show({ ...juliaOf(x, y, { paletteId, relief }), iterations: 300 });
  }, [x, y, paletteId, relief]);

  const imaginary = formatConstant(Math.abs(y));
  return (
    <figure className={styles.preview}>
      <canvas ref={canvasRef} role="img" aria-label={text.preview} />
      <figcaption>c = {formatConstant(x)} {y < 0 ? "−" : "+"} {imaginary}i</figcaption>
      <button type="button" onClick={() => onOpen(juliaOf(x, y, { paletteId, relief }))}>{text.previewOpen}</button>
    </figure>
  );
}
