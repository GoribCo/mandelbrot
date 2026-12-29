"use client";

import { useEffect, useRef, type RefObject } from "react";
import { MapRenderer, type RenderStatus } from "@/lib/drawing/MapRenderer";

export interface ChartSize { width: number; height: number }

/** Keeps the drawing as sharp as the screen when its canvas changes size. */
function followSize(canvas: HTMLCanvasElement, renderer: MapRenderer, onSize?: (size: ChartSize, canvas: HTMLCanvasElement) => void): ResizeObserver {
  const observer = new ResizeObserver(() => {
    const { width, height } = canvas.getBoundingClientRect();
    if (width < 1 || height < 1) return;
    const density = Math.min(2, window.devicePixelRatio || 1);
    onSize?.({ width, height }, canvas);
    renderer.resize(Math.round(width * density), Math.round(height * density));
  });
  observer.observe(canvas);
  return observer;
}

/**
 * Draws on a canvas for as long as it is on the page. Give the ref that comes back a view with `show`.
 * `onStatus` and `onSize` must stay the same functions, or the drawing starts afresh.
 */
export function useMapRenderer(canvasRef: RefObject<HTMLCanvasElement | null>, { workers, onStatus, onSize }: {
  /** At most this many, if not the usual number. */
  workers?: number;
  onStatus?: (status: RenderStatus) => void;
  onSize?: (size: ChartSize, canvas: HTMLCanvasElement) => void;
}): RefObject<MapRenderer | null> {
  const rendererRef = useRef<MapRenderer | null>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const renderer = new MapRenderer(canvas, onStatus, workers);
    rendererRef.current = renderer;
    const observer = followSize(canvas, renderer, onSize);
    return () => {
      observer.disconnect();
      renderer.dispose();
      rendererRef.current = null;
    };
  }, [canvasRef, workers, onStatus, onSize]);
  return rendererRef;
}
