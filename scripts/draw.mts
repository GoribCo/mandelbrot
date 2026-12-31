/** Draws picture files with the same formulas as the explorer, on several threads. */
import { availableParallelism } from "node:os";
import { Worker, isMainThread, parentPort } from "node:worker_threads";
import sharp from "sharp";
import { findFractal } from "../src/lib/config/fractals.ts";
import { hasRoots, type FractalKind, type FractalParams } from "../src/lib/fractals/index.ts";
import { renderRows } from "../src/lib/fractals/render.ts";
import { colourise, findPalette } from "../src/lib/palettes.ts";
import { autoIterations, pixelSizeFor } from "../src/lib/view.ts";

export interface PictureFile {
  /** Its ending says which format it gets. */
  file: string;
  kind: FractalKind;
  params: FractalParams;
  x: number;
  y: number;
  zoom: number;
  width: number;
  height: number;
  paletteId?: string;
  /** Overrides the size worked out from the zoom. */
  pixelSize?: number;
  /** Each pixel averages this many samples across and down. Usually 2. */
  samples?: number;
}

async function draw({ kind, params, x, y, zoom, samples = 2, ...picture }: PictureFile): Promise<void> {
  const width = Math.round(picture.width * samples);
  const height = Math.round(picture.height * samples);
  const pixelSize = picture.pixelSize
    ? picture.pixelSize / samples
    : pixelSizeFor({ kind, zoom }, width, height);
  const { values, roots } = renderRows({
    kind, params, zoom, pixelSize, width, height,
    // Shapes built in levels stop at the smallest piece that shows. More would only add specks.
    maxIterations: autoIterations(kind, zoom) * (findFractal(kind)?.levels ? 1 : 2),
    centerX: x, centerY: y, rowStart: 0, rowEnd: height,
  });
  const pixels = new Uint8Array(width * height * 4);
  colourise(values, roots, width, findPalette(picture.paletteId ?? null), hasRoots(kind), pixels);
  const image = sharp(pixels, { raw: { width, height, channels: 4 } })
    .resize(picture.width, picture.height)
    .removeAlpha();
  const { file } = picture;
  if (file.endsWith(".png")) await image.png({ palette: true, quality: 90 }).toFile(file);
  else if (file.endsWith(".jpg")) await image.jpeg({ quality: 84 }).toFile(file);
  else await image.webp({ quality: 82 }).toFile(file);
}

/** Draws them all, on `threads` threads. */
export async function drawFiles(pictures: readonly PictureFile[], threads = Math.floor(availableParallelism() / 2)): Promise<void> {
  const queue = [...pictures];
  await Promise.all(
    Array.from({ length: Math.min(queue.length, Math.max(1, threads)) }, () =>
      new Promise<void>((resolve, reject) => {
        const worker = new Worker(new URL(import.meta.url));
        const next = () => {
          const picture = queue.shift();
          if (picture) worker.postMessage(picture);
          else void worker.terminate().then(() => resolve());
        };
        worker.on("message", next);
        worker.on("error", reject);
        next();
      }),
    ),
  );
}

if (!isMainThread) {
  parentPort!.on("message", async (picture: PictureFile) => {
    await draw(picture);
    parentPort!.postMessage("done");
  });
}
