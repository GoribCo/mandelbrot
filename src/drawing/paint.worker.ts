import { renderBand, type DeepRequest } from "../lib/deep";
import { hasRoots } from "../fractals";
import type { RenderRequest } from "../fractals/render";
import { colourise, findPalette } from "../lib/palettes";

/** Rows and sizes are those of the finished picture. */
export interface PaintJob extends RenderRequest {
  /** For a place too deep for ordinary numbers. */
  exact?: DeepRequest;
  paletteId: string;
  relief: boolean;
  /** Each pixel averages this many samples across and down. */
  samples: number;
  /** Width of contour lines, in samples. */
  reach: number;
}

export interface PaintResult {
  rowStart: number;
  pixels: Uint8ClampedArray<ArrayBuffer>;
}

// The project is typed for pages, so describe the two worker features used here.
const scope = self as unknown as {
  onmessage: ((event: MessageEvent<PaintJob>) => void) | null;
  postMessage(message: PaintResult, transfer: Transferable[]): void;
};

/** Colours the strip here as well, so that the page never holds all the samples of a large picture. */
scope.onmessage = ({ data }) => {
  const { samples, reach, width, height, rowStart, rowEnd } = data;
  const wide = width * samples;
  const { values, roots } = renderBand({
    ...data,
    width: wide,
    height: height * samples,
    pixelSize: data.pixelSize / samples,
    rowStart: rowStart * samples,
    // Some rows more, so that contour lines join up with the next strip.
    rowEnd: Math.min(height * samples, rowEnd * samples + reach),
  });
  const fine = new Uint8Array(values.length * 4);
  colourise(values, roots, wide, findPalette(data.paletteId), hasRoots(data.kind), fine, data.relief, reach);
  const pixels = new Uint8ClampedArray(width * (rowEnd - rowStart) * 4);
  const count = samples * samples;
  for (let row = 0, o = 0; row < rowEnd - rowStart; row++) {
    for (let column = 0; column < width; column++) {
      for (let channel = 0; channel < 4; channel++, o++) {
        let sum = 0;
        for (let i = 0; i < samples; i++) {
          let at = ((row * samples + i) * wide + column * samples) * 4 + channel;
          for (let j = 0; j < samples; j++, at += 4) sum += fine[at];
        }
        pixels[o] = sum / count;
      }
    }
  }
  scope.postMessage({ rowStart, pixels }, [pixels.buffer]);
};
