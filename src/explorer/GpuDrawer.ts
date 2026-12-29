import type { DeepRequest } from "../lib/deep";
import { suitsGpu } from "../lib/gpuFormulas";
import type { Picture } from "./gpu";
import type { GpuJob, GpuResult } from "./gpu.worker";

/** A chip that has not answered for this long is not worth waiting for. */
const PATIENCE_MS = 3000;
/** Set once it turns out that this device has no chip that can be used. */
let useless = false;

interface Answers {
  onRows(rowStart: number, values: Float32Array<ArrayBuffer>): void;
  /** It cannot draw this picture, so it must be drawn the usual way. */
  onRefused(): void;
}

/** Draws pictures on the graphics chip, one at a time. */
export class GpuDrawer {
  private worker: Worker | null = null;
  private answers: Answers | null = null;
  private id = 0;
  /** Rows still to come. */
  private unfinished = 0;
  private timer: ReturnType<typeof setTimeout> | undefined;

  /** Starts a picture and drops the one before. False if it is no picture for a chip. */
  draw(picture: Picture & { exact?: DeepRequest }, answers: Answers): boolean {
    this.cancel();
    if (useless || picture.exact || !suitsGpu(picture)) return false;
    try {
      this.worker ??= this.start();
    } catch {
      return false;
    }
    this.answers = answers;
    this.unfinished = picture.height;
    this.worker.postMessage({ id: ++this.id, picture } satisfies GpuJob);
    this.wait();
    return true;
  }

  /** Drops the picture being drawn. */
  cancel(): void {
    clearTimeout(this.timer);
    this.answers = null;
  }

  /** Also gives back the chip. The next picture starts it again. */
  stop(): void {
    this.cancel();
    this.worker?.terminate();
    this.worker = null;
  }

  private start(): Worker {
    const worker = new Worker(new URL("./gpu.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = ({ data }: MessageEvent<GpuResult>) => {
      const { answers } = this;
      if (!answers || data.id !== this.id) return;
      if ("refused" in data) {
        this.cancel();
        answers.onRefused();
      } else {
        this.unfinished -= data.values.length / data.width;
        // Once all rows are here, there is nothing left to wait for.
        if (this.unfinished > 0) this.wait();
        else this.cancel();
        answers.onRows(data.rowStart, data.values);
      }
    };
    worker.onerror = (event) => {
      event.preventDefault();
      this.giveUp();
    };
    return worker;
  }

  private wait(): void {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.giveUp(), PATIENCE_MS);
  }

  private giveUp(): void {
    useless = true;
    const { answers } = this;
    this.stop();
    answers?.onRefused();
  }
}
