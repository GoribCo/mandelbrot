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
  async paint(view: ViewState, canvas: HTMLCanvasElement, pixelSize: number, samples: number, onProgress?: (share: number) => void, turns = 0): Promise<void> {
    const { width, height } = canvas;
    const context = canvas.getContext("2d", { alpha: false });
    if (!context) throw new Error("This browser cannot draw a picture of this size.");
    const strips = Math.ceil(height / STRIP_ROWS);
    let done = 0;
    await this.paintStrips({
      view, width, height, pixelSize, samples, reach: 1, stripRows: STRIP_ROWS, turns,
      onStrip(rowStart, pixels) {
        context.putImageData(new ImageData(pixels, width), 0, rowStart);
        onProgress?.(++done / strips);
      },
    });
  }

  /** Hands over each strip when it is done, in any order. A worker goes on once `onStrip` has. */
  paintStrips({ view, width, height, pixelSize, samples, reach, stripRows, turns, onStrip }: {
    view: ViewState;
    width: number;
    height: number;
    pixelSize: number;
    samples: number;
    /** Width of contour lines, in samples. */
    reach: number;
    stripRows: number;
    /** Quarter turns clockwise. */
    turns: number;
    onStrip: (rowStart: number, pixels: Uint8ClampedArray<ArrayBuffer>) => void | Promise<void>;
  }): Promise<void> {
    return new Promise((resolve, reject) => {
      if (this.stopped) throw new Error("Stopped.");
      this.cancel = reject;
      const strips = Math.ceil(height / stripRows);
      let next = 0;
      let done = 0;
      const feed = (worker: Worker) => {
        if (next >= strips) return;
        const rowStart = next++ * stripRows;
        worker.postMessage({
          kind: view.kind,
          params: view.params,
          maxIterations: iterationsFor(view),
          ...placeFor(view),
          pixelSize, width, height, rowStart,
          rowEnd: Math.min(height, rowStart + stripRows),
          paletteId: view.paletteId,
          relief: view.relief,
          samples, reach, turns,
        } satisfies PaintJob);
      };
      for (const worker of this.workers) {
        worker.onerror = () => {
          this.stop();
          reject(new Error("The picture could not be drawn."));
        };
        worker.onmessage = async ({ data: { rowStart, pixels } }: MessageEvent<PaintResult>) => {
          try {
            await onStrip(rowStart, pixels);
          } catch (error) {
            return reject(error);
          }
          if (++done === strips) resolve();
          else if (!this.stopped) feed(worker);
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

/** Size of a pixel in a picture that holds everything on a chart of `shown` pixels, with more around it if the shape differs. */
export function pixelSizeToShow(view: ViewState, size: { width: number; height: number }, shown: { width: number; height: number }, turns: number): number {
  const [width, height] = turns % 2 ? [size.height, size.width] : [size.width, size.height];
  const seen = pixelSizeFor(view, shown.width, shown.height);
  return Math.max((seen * shown.width) / width, (seen * shown.height) / height);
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
  /** Quarter turns clockwise. */
  turns = 0,
): Promise<HTMLCanvasElement> {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const painter = new Painter();
  signal.addEventListener("abort", () => painter.stop(signal.reason));
  try {
    await painter.paint(view, canvas, pixelSizeToShow(view, canvas, shown, turns), 2, onProgress, turns);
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
export function drawLabel(context: CanvasRenderingContext2D, label: string, { width, height } = context.canvas as { width: number; height: number }): void {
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
