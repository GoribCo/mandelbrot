"use client";

import { useEffect, useRef } from "react";
import type { ExplorerText } from "@/lib/i18n";
import { useMapRenderer } from "@/components/chart/useMapRenderer";
import { juliaOf, type ViewState } from "@/lib/view";
import { formatConstant } from "./format";
import styles from "./Explorer.module.css";

/** Few, as the chart has its own. */
const WORKERS = 2;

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
  const rendererRef = useMapRenderer(canvasRef, { workers: WORKERS });

  useEffect(() => {
    rendererRef.current?.show({ ...juliaOf(x, y, { paletteId, relief }), iterations: 300 });
  }, [rendererRef, x, y, paletteId, relief]);

  const imaginary = formatConstant(Math.abs(y));
  return (
    <figure className={styles.preview}>
      <canvas ref={canvasRef} role="img" aria-label={text.preview} />
      <figcaption>c = {formatConstant(x)} {y < 0 ? "−" : "+"} {imaginary}i</figcaption>
      <button type="button" onClick={() => onOpen(juliaOf(x, y, { paletteId, relief }))}>{text.previewOpen}</button>
    </figure>
  );
}
