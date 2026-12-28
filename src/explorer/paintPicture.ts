import { iterationsFor, pixelSizeFor, type ViewState } from "@/lib/view";
import type { PaintJob, PaintResult } from "./paint.worker";

const STRIP_ROWS = 24;

/**
 * Draws a view as a finished picture of any size. Everything that shows on a chart of
 * `shown` pixels is in it, with more around it if the shape differs.
 */
export function paintPicture(
  view: ViewState,
  { width, height }: { width: number; height: number },
  shown: { width: number; height: number },
  onProgress: (share: number) => void,
  signal: AbortSignal,
): Promise<HTMLCanvasElement> {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d", { alpha: false });
    if (!context) throw new Error("This browser cannot draw a picture of this size.");
    const seen = pixelSizeFor(view, shown.width, shown.height);
    const pixelSize = Math.max((seen * shown.width) / width, (seen * shown.height) / height);
    const strips = Math.ceil(height / STRIP_ROWS);
    let next = 0;
    let done = 0;
    const count = Math.min(8, Math.max(1, (navigator.hardwareConcurrency || 4) - 1));
    const workers = Array.from({ length: count }, () =>
      new Worker(new URL("./paint.worker.ts", import.meta.url), { type: "module" }));
    const stop = () => workers.forEach((worker) => worker.terminate());
    const fail = (reason: unknown) => {
      stop();
      reject(reason);
    };
    const feed = (worker: Worker) => {
      if (next >= strips) return;
      const rowStart = next++ * STRIP_ROWS;
      worker.postMessage({
        kind: view.kind,
        params: view.params,
        maxIterations: iterationsFor(view),
        centerX: view.x,
        centerY: view.y,
        pixelSize, width, height, rowStart,
        rowEnd: Math.min(height, rowStart + STRIP_ROWS),
        paletteId: view.paletteId,
        samples: 2,
      } satisfies PaintJob);
    };
    signal.addEventListener("abort", () => fail(signal.reason));
    for (const worker of workers) {
      worker.onerror = () => fail(new Error("The picture could not be drawn."));
      worker.onmessage = ({ data: { rowStart, pixels } }: MessageEvent<PaintResult>) => {
        context.putImageData(new ImageData(pixels, width), 0, rowStart);
        onProgress(++done / strips);
        if (done === strips) {
          stop();
          resolve(canvas);
        } else feed(worker);
      };
      feed(worker);
    }
  });
}

/** A copy of the picture with the site's name in the corner. */
export function withLabel(picture: HTMLCanvasElement, label: string): HTMLCanvasElement {
  const { width, height } = picture;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { alpha: false })!;
  context.drawImage(picture, 0, 0);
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
  return canvas;
}
