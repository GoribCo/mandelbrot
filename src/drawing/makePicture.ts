import { PngWriter } from "@/lib/png";
import { pixelSizeIn, type Framing, type Size } from "@/lib/framing";
import { isLarge } from "@/lib/pictureSize";
import { Painter, contourReach, drawLabel, paintPicture, withLabel } from "./paintPicture";

export const DOTS_PER_INCH = 300;
/** Points across and down in each dot. */
const SAMPLES = 2;
const STRIP_ROWS = 64;
/** The small copy to look at. A strip becomes whole rows of it, so no seams show. */
const SHRINK = 8;
/** Finished strips that may wait for one before them. */
const MOST_WAITING = 24;

/** The label as pixels, with its place in the picture. */
function labelPatch(label: string, size: Size): { left: number; top: number; image: ImageData } {
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(size.width / 2);
  canvas.height = Math.ceil(Math.min(size.width, size.height) / 8);
  const left = size.width - canvas.width;
  const top = size.height - canvas.height;
  const context = canvas.getContext("2d")!;
  context.translate(-left, -top);
  drawLabel(context, label, size);
  return { left, top, image: context.getImageData(0, 0, canvas.width, canvas.height) };
}

interface Order {
  framing: Framing;
  size: Size;
  /** The size of the chart. */
  shown: Size;
  label: string | null;
  /** With `preview`, the rows from the top down to this share of it are done. */
  onProgress: (share: number, preview?: HTMLCanvasElement) => void;
  signal: AbortSignal;
}
interface Made {
  file: Blob;
  preview: HTMLCanvasElement;
}

/** Draws a view in full size: as a JPEG, or as a PNG if it is too large for a canvas. */
export async function makePicture(order: Order): Promise<Made> {
  const { framing, size, shown, label, onProgress, signal } = order;
  if (isLarge(size)) return makeLarge(order);
  const picture = await paintPicture(framing, size, shown, onProgress, signal);
  const preview = label ? withLabel(picture, label) : picture;
  const file = await new Promise<Blob | null>((done) => preview.toBlob(done, "image/jpeg", 0.93));
  signal.throwIfAborted();
  if (!file) throw new Error("This browser cannot make a picture of this size.");
  return { file, preview };
}

/** The file is written strip by strip, as the whole picture is larger than some phones allow a canvas to be. */
async function makeLarge({ framing, size, shown, label, onProgress, signal }: Order): Promise<Made> {
  const { width, height } = size;
  const patch = label ? labelPatch(label, size) : null;
  const preview = document.createElement("canvas");
  preview.width = Math.round(width / SHRINK);
  preview.height = Math.round(height / SHRINK);
  const small = preview.getContext("2d", { alpha: false });
  const strip = document.createElement("canvas");
  strip.width = width;
  const wide = strip.getContext("2d", { alpha: false });
  if (!small || !wide) throw new Error("This browser cannot draw a picture of this size.");
  small.imageSmoothingQuality = "high";

  function addLabel(pixels: Uint8ClampedArray, rowStart: number): void {
    if (!patch) return;
    const { left, top, image } = patch;
    const rows = pixels.length / 4 / width;
    for (let row = Math.max(rowStart, top); row < rowStart + rows; row++) {
      for (let x = 0; x < image.width; x++) {
        const from = ((row - top) * image.width + x) * 4;
        const cover = image.data[from + 3] / 255;
        if (!cover) continue;
        const to = ((row - rowStart) * width + left + x) * 4;
        for (let i = 0; i < 3; i++) pixels[to + i] += (image.data[from + i] - pixels[to + i]) * cover;
      }
    }
  }

  const writer = new PngWriter(width, height, DOTS_PER_INCH);
  const waiting = new Map<number, Uint8ClampedArray<ArrayBuffer>>();
  let nextRow = 0;
  let writing: Promise<void> | null = null;
  /** Writes the strips that are next in line. */
  async function write(): Promise<void> {
    for (let pixels = waiting.get(nextRow); pixels; pixels = waiting.get(nextRow)) {
      waiting.delete(nextRow);
      const rowStart = nextRow;
      nextRow += pixels.length / 4 / width;
      addLabel(pixels, rowStart);
      strip.height = nextRow - rowStart;
      wide!.putImageData(new ImageData(pixels, width), 0, 0);
      small!.drawImage(strip, 0, rowStart / SHRINK, width / SHRINK, strip.height / SHRINK);
      await writer.write(pixels);
      onProgress(nextRow / height, preview);
    }
  }

  const painter = new Painter();
  const stop = () => painter.stop(signal.reason);
  signal.addEventListener("abort", stop);
  try {
    signal.throwIfAborted();
    await painter.paintStrips({
      view: framing.view, width, height,
      pixelSize: pixelSizeIn(framing, size, shown),
      samples: SAMPLES,
      reach: contourReach(size, SAMPLES),
      stripRows: STRIP_ROWS,
      angle: framing.angle,
      async onStrip(rowStart, pixels) {
        waiting.set(rowStart, pixels);
        writing ??= write().finally(() => {
          writing = null;
        });
        // The strips being waited for are in the hands of other workers, so this always ends.
        if (rowStart < nextRow || waiting.size > MOST_WAITING) await writing;
      },
    });
    while (writing || waiting.size) await (writing ?? write());
    signal.throwIfAborted();
    return { file: await writer.finish(), preview };
  } catch (error) {
    writer.stop();
    throw error;
  } finally {
    signal.removeEventListener("abort", stop);
    painter.stop();
  }
}
