import { isTyped } from "../fractals";
import { Gpu, MOST_ROWS, type Picture } from "./gpu";

export interface GpuJob {
  id: number;
  picture: Picture;
}

/** Some rows from `rowStart` on, or word that it cannot draw this picture as it should be. */
export type GpuResult =
  | { id: number; width: number; rowStart: number; values: Float32Array<ArrayBuffer> }
  | { id: number; refused: true };

// The project is typed for pages, so describe the two worker features used here.
const scope = self as unknown as {
  onmessage: ((event: MessageEvent<GpuJob>) => void) | null;
  postMessage(message: GpuResult, transfer?: Transferable[]): void;
};

/** Longer and the screen, which the same chip draws, would stutter. */
const LONG_MS = 12;
let gpu: Gpu | undefined;
let newest = 0;
let rows = 16;

/** Lets a newer job arrive. */
const pause = () => new Promise<void>((resolve) => {
  const { port1, port2 } = new MessageChannel();
  port1.onmessage = () => {
    port1.close();
    resolve();
  };
  port2.postMessage(null);
});

/** Draws one picture at a time. A new one ends the one before. */
scope.onmessage = async ({ data: { id, picture } }) => {
  newest = id;
  // Several may have come while the last rows were drawn.
  await pause();
  if (newest !== id) return;
  gpu ??= new Gpu();
  let suits = false;
  try {
    suits = gpu.suits(picture);
  } catch (error) {
    // A chip may choke on a long formula of somebody, and still be fine for all others.
    if (!isTyped(picture.kind)) throw error;
  }
  if (!suits) return scope.postMessage({ id, refused: true });
  for (let rowStart = 0; rowStart < picture.height;) {
    const rowEnd = Math.min(picture.height, rowStart + rows);
    const startedAt = performance.now();
    const values = gpu.rows({ ...picture, rowStart, rowEnd });
    const took = performance.now() - startedAt;
    if (took < LONG_MS / 2) rows = Math.min(MOST_ROWS, rows * 2);
    else if (took > LONG_MS) rows = Math.max(4, rows >> 1);
    scope.postMessage({ id, width: picture.width, rowStart, values }, [values.buffer]);
    rowStart = rowEnd;
    await pause();
    if (newest !== id) return;
  }
};

// An error in the async part above would otherwise go unnoticed by the page.
self.addEventListener("unhandledrejection", (event) => {
  throw event.reason;
});
