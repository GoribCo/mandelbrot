import { pixelSizeIn, type Framing, type Size } from "@/lib/framing";
import { iterationsFor, placeFor, type ViewState } from "@/lib/view";
import type { PaintJob, PaintResult } from "./paint.worker";
import { workerCount } from "./workerCount";

const STRIP_ROWS = 24;
const SAMPLES = 2;
/** Contour lines are as wide as on a chart with this many pixels along its shorter side, or they would vanish in large pictures. */
const CHART_PIXELS = 1000;

/** Width of contour lines, in samples. */
export const contourReach = ({ width, height }: Size, samples: number) => Math.max(1, Math.round((samples * Math.min(width, height)) / CHART_PIXELS));

/** Draws finished pictures, one at a time, with workers that it keeps until `stop`. */
export class Painter {
  private readonly workers: Worker[];
  private cancel: ((reason: unknown) => void) | null = null;
  private stopped = false;

  constructor(most = 8) {
    const count = workerCount(most);
    this.workers = Array.from({ length: count }, () =>
      new Worker(new URL("./paint.worker.ts", import.meta.url), { type: "module" }));
  }

  /** Fills the canvas. Each of its pixels averages `samples` × `samples` points. */
  async paint(view: ViewState, canvas: HTMLCanvasElement, pixelSize: number, samples: number, onProgress?: (share: number) => void, angle = 0, reach = 1): Promise<void> {
    const { width, height } = canvas;
    const context = canvas.getContext("2d", { alpha: false });
    if (!context) throw new Error("This browser cannot draw a picture of this size.");
    const strips = Math.ceil(height / STRIP_ROWS);
    let done = 0;
    await this.paintStrips({
      view, width, height, pixelSize, samples, reach, stripRows: STRIP_ROWS, angle,
      onStrip(rowStart, pixels) {
        context.putImageData(new ImageData(pixels, width), 0, rowStart);
        onProgress?.(++done / strips);
      },
    });
  }

  /** Hands over each strip when it is done, in any order. A worker goes on once `onStrip` has. */
  paintStrips({ view, width, height, pixelSize, samples, reach, stripRows, angle, onStrip }: {
    view: ViewState;
    width: number;
    height: number;
    pixelSize: number;
    samples: number;
    /** Width of contour lines, in samples. */
    reach: number;
    stripRows: number;
    /** Degrees clockwise. */
    angle: number;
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
          zoom: view.zoom,
          ...placeFor(view),
          pixelSize, width, height, rowStart,
          rowEnd: Math.min(height, rowStart + stripRows),
          paletteId: view.paletteId,
          relief: view.relief,
          samples, reach, angle,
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

/** Draws a finished picture. */
export async function paintPicture(
  framing: Framing,
  size: Size,
  /** The size of the chart. */
  shown: Size,
  onProgress: (share: number) => void,
  signal: AbortSignal,
): Promise<HTMLCanvasElement> {
  const canvas = document.createElement("canvas");
  canvas.width = size.width;
  canvas.height = size.height;
  const painter = new Painter();
  signal.addEventListener("abort", () => painter.stop(signal.reason));
  try {
    await painter.paint(framing.view, canvas, pixelSizeIn(framing, size, shown), SAMPLES, onProgress, framing.angle, contourReach(size, SAMPLES));
  } finally {
    painter.stop();
  }
  return canvas;
}

/** Pictures of one size can differ only in this, so it keeps their files apart. */
export function angleName(angle: number): string {
  const whole = Math.round(((angle % 360) + 360) % 360) % 360;
  return whole ? `-rotated-${whole}` : "";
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
