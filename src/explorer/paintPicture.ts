import { iterationsFor, pixelSizeFor, placeFor, type ViewState } from "@/lib/view";
import type { PaintJob, PaintResult } from "./paint.worker";

const STRIP_ROWS = 24;

/** Draws finished pictures, one at a time, with workers that it keeps until `stop`. */
export class Painter {
  private readonly workers: Worker[];
  private cancel: ((reason: unknown) => void) | null = null;
  private stopped = false;

  constructor() {
    const count = Math.min(8, Math.max(1, (navigator.hardwareConcurrency || 4) - 1));
    this.workers = Array.from({ length: count }, () =>
      new Worker(new URL("./paint.worker.ts", import.meta.url), { type: "module" }));
  }

  /** Fills the canvas. Each of its pixels averages `samples` × `samples` points. */
  paint(view: ViewState, canvas: HTMLCanvasElement, pixelSize: number, samples: number, onProgress?: (share: number) => void): Promise<void> {
    return new Promise((resolve, reject) => {
      if (this.stopped) throw new Error("Stopped.");
      const { width, height } = canvas;
      const context = canvas.getContext("2d", { alpha: false });
      if (!context) throw new Error("This browser cannot draw a picture of this size.");
      this.cancel = reject;
      const strips = Math.ceil(height / STRIP_ROWS);
      let next = 0;
      let done = 0;
      const feed = (worker: Worker) => {
        if (next >= strips) return;
        const rowStart = next++ * STRIP_ROWS;
        worker.postMessage({
          kind: view.kind,
          params: view.params,
          maxIterations: iterationsFor(view),
          ...placeFor(view),
          pixelSize, width, height, rowStart,
          rowEnd: Math.min(height, rowStart + STRIP_ROWS),
          paletteId: view.paletteId,
          relief: view.relief,
          samples,
        } satisfies PaintJob);
      };
      for (const worker of this.workers) {
        worker.onerror = () => {
          this.stop();
          reject(new Error("The picture could not be drawn."));
        };
        worker.onmessage = ({ data: { rowStart, pixels } }: MessageEvent<PaintResult>) => {
          context.putImageData(new ImageData(pixels, width), 0, rowStart);
          done++;
          onProgress?.(done / strips);
          if (done === strips) resolve();
          else feed(worker);
        };
        feed(worker);
      }
    });
  }

  /** Ends the picture being drawn, with an error, and all the workers. */
  stop(reason: unknown = new Error("Stopped.")): void {
    this.stopped = true;
    for (const worker of this.workers) worker.terminate();
    this.cancel?.(reason);
  }
}

/**
 * Draws a view as a finished picture of any size. Everything that shows on a chart of
 * `shown` pixels is in it, with more around it if the shape differs.
 */
export async function paintPicture(
  view: ViewState,
  { width, height }: { width: number; height: number },
  shown: { width: number; height: number },
  onProgress: (share: number) => void,
  signal: AbortSignal,
): Promise<HTMLCanvasElement> {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const seen = pixelSizeFor(view, shown.width, shown.height);
  const pixelSize = Math.max((seen * shown.width) / width, (seen * shown.height) / height);
  const painter = new Painter();
  signal.addEventListener("abort", () => painter.stop(signal.reason));
  try {
    await painter.paint(view, canvas, pixelSize, 2, onProgress);
  } finally {
    painter.stop();
  }
  return canvas;
}

/** A copy of the picture with the site's name in the corner. */
export function withLabel(picture: HTMLCanvasElement, label: string): HTMLCanvasElement {
  const { width, height } = picture;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { alpha: false })!;
  context.drawImage(picture, 0, 0);
  drawLabel(context, label);
  return canvas;
}

/** Writes the site's name in the corner. */
export function drawLabel(context: CanvasRenderingContext2D, label: string): void {
  const { width, height } = context.canvas;
  const size = Math.round(Math.min(width, height) * 0.024);
  context.font = `800 ${size}px ${getComputedStyle(document.body).fontFamily}`;
  context.textBaseline = "middle";
  const boxWidth = context.measureText(label).width + size * 1.2;
  const boxHeight = size * 1.8;
  const left = width - boxWidth - size * 1.2;
  const top = height - boxHeight - size * 1.2;
  context.fillStyle = "#f7fbfa";
  context.fillRect(left, top, boxWidth, boxHeight);
  context.fillStyle = "#14313d";
  context.fillText(label, left + size * 0.6, top + boxHeight / 2);
}
