import { hasRoots } from "@/lib/fractals";
import { colourise, findPalette, paintFlow, prepareFlow, type Palette } from "@/lib/palettes";
import { toNumber } from "@/lib/fixed";
import { iterationsFor, pixelSizeFor, placeFor, type ViewState } from "@/lib/view";
import type { WorkerJob, WorkerResult } from "./fractal.worker";
import { GpuDrawer } from "./GpuDrawer";
import { workerCount } from "./workerCount";

export type RenderStatus = "drawing" | "done" | "failed";

interface Job {
  id: number;
  view: ViewState;
  pixelSize: number;
  startedAt: number;
  /** First rows of the bands not yet handed out, next one last. */
  waiting: number[];
  /** Rows still to come. */
  unfinished: number;
  values: Float32Array<ArrayBuffer>;
  roots: Uint8Array<ArrayBuffer>;
}

type Rows = Pick<WorkerResult, "rowStart" | "values" | "roots">;

const BAND_ROWS = 16;
/** While the view keeps moving, a picture gets this long before a newer one replaces it. */
const RESTART_MS = 120;
/** Moving colours take this long to go round once: slow enough to never flicker. */
const COLOUR_CYCLE_MS = 24_000;
const FRAME_MS = 30;

/** A finished picture taken apart for moving its colours. */
interface Moving {
  job: Job;
  paletteId: string;
  relief: boolean;
  places: Uint16Array;
  veil: HTMLCanvasElement | null;
  image: ImageData;
  pixels: Uint32Array;
}

/**
 * Draws a view on a canvas, on the graphics chip where that is good enough and with a pool of workers
 * otherwise. When the view moves, the old
 * picture is shifted into place at once and the new one is drawn over it.
 */
export class MapRenderer {
  private readonly context: CanvasRenderingContext2D;
  private readonly scratch = document.createElement("canvas");
  private readonly workers: Worker[];
  private readonly idle: Worker[];
  private readonly gpu = new GpuDrawer();
  private view: ViewState | null = null;
  private job: Job | null = null;
  private lastId = 0;
  private timer: ReturnType<typeof setTimeout> | undefined;
  /** How far the colours have moved since they were set off, in cycles. */
  private moved = 0;
  private frame = 0;
  private moving: Moving | null = null;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly onStatus: (status: RenderStatus) => void = () => {},
    maxWorkers = 8,
  ) {
    const context = canvas.getContext("2d", { alpha: false });
    if (!context) throw new Error("This browser cannot draw on a canvas.");
    this.context = context;
    const count = workerCount(maxWorkers);
    this.workers = Array.from({ length: count }, () => {
      const worker = new Worker(new URL("./fractal.worker.ts", import.meta.url), { type: "module" });
      worker.onmessage = (event: MessageEvent<WorkerResult>) => this.receive(worker, event.data);
      worker.onerror = () => this.onStatus("failed");
      return worker;
    });
    this.idle = [...this.workers];
  }

  dispose(): void {
    clearTimeout(this.timer);
    cancelAnimationFrame(this.frame);
    for (const worker of this.workers) worker.terminate();
    this.gpu.stop();
    this.job = null;
  }

  /** Lets the colours flow towards the coast. They wait while a new picture is drawn. */
  moveColours(): void {
    cancelAnimationFrame(this.frame);
    let last = performance.now();
    const step = (now: number) => {
      this.frame = requestAnimationFrame(step);
      const passed = now - last;
      if (passed < FRAME_MS) return;
      last = now;
      const { job } = this;
      if (!job || job.unfinished > 0 || job.view !== this.view) return;
      this.moved += Math.min(100, passed) / COLOUR_CYCLE_MS;
      this.paintMoved(job);
    };
    this.frame = requestAnimationFrame(step);
  }

  /** Stops them, and tells how far they are from where the colours of the view belong. */
  holdColours(): number {
    cancelAnimationFrame(this.frame);
    const shift = this.palette().shift ?? 0;
    this.moved = 0;
    this.moving = null;
    return shift;
  }

  /** The colours of the view, moved by as much as they have flowed. */
  private palette(job?: Job): Palette {
    const palette = findPalette((this.view ?? job?.view)?.paletteId ?? null);
    const shift = (palette.shift ?? 0) + this.moved;
    return { ...palette, shift: shift - Math.floor(shift) };
  }

  private paintMoved(job: Job): void {
    const { paletteId, relief } = job.view;
    const byRoot = hasRoots(job.view.kind);
    const palette = this.palette();
    if (this.moving?.job !== job || this.moving.paletteId !== paletteId || this.moving.relief !== relief) {
      const { width, height } = this.canvas;
      const { places, veil } = prepareFlow(job.values, job.roots, width, palette, byRoot, relief);
      const image = new ImageData(width, height);
      let cover: HTMLCanvasElement | null = null;
      if (veil) {
        cover = document.createElement("canvas");
        cover.width = width;
        cover.height = height;
        cover.getContext("2d")?.putImageData(new ImageData(veil, width, height), 0, 0);
      }
      this.moving = { job, paletteId, relief, places, veil: cover, image, pixels: new Uint32Array(image.data.buffer) };
    }
    const { places, veil, image, pixels } = this.moving;
    paintFlow(places, palette, byRoot, palette.shift ?? 0, pixels);
    this.context.putImageData(image, 0, 0);
    if (veil) this.context.drawImage(veil, 0, 0);
  }

  resize(width: number, height: number): void {
    // Hidden, or squeezed out by an open keyboard. A canvas without a size cannot be copied, so keep the last one.
    if (width < 1 || height < 1) return;
    if (this.canvas.width === width && this.canvas.height === height) return;
    const { view, canvas, scratch } = this;
    // Setting the size empties the canvas, so carry the old picture over until the new one is drawn.
    if (view) {
      scratch.width = canvas.width;
      scratch.height = canvas.height;
      scratch.getContext("2d")?.drawImage(canvas, 0, 0);
    }
    const before = view && this.pixelSize(view);
    canvas.width = width;
    canvas.height = height;
    if (view && before) {
      const scale = before / this.pixelSize(view);
      this.fillBackground();
      this.context.drawImage(scratch, (width - scratch.width * scale) / 2, (height - scratch.height * scale) / 2, scratch.width * scale, scratch.height * scale);
      this.start();
    }
  }

  show(view: ViewState): void {
    const previous = this.view;
    if (previous === view) return;
    this.view = view;
    if (!previous) {
      this.fillBackground();
      this.start();
      return;
    }
    const sameShape =
      previous.kind === view.kind &&
      previous.params === view.params &&
      iterationsFor(previous) === iterationsFor(view);
    const samePlace =
      previous.x === view.x && previous.y === view.y && previous.zoom === view.zoom;

    if (sameShape && samePlace) {
      // Only the colours changed, so the computed values still hold.
      if (this.job && this.job.view === previous) {
        this.job.view = view;
        this.paintAll(this.job);
      }
      return;
    }
    if (previous.kind === view.kind && !samePlace) this.moveOldPicture(previous, view);
    this.schedule();
  }

  private pixelSize(view: ViewState): number {
    return pixelSizeFor(view, this.canvas.width, this.canvas.height);
  }

  private fillBackground(): void {
    this.context.fillStyle = findPalette(this.view?.paletteId ?? null).stops[1];
    this.context.fillRect(0, 0, this.canvas.width, this.canvas.height);
  }

  private moveOldPicture(from: ViewState, to: ViewState): void {
    const { width, height } = this.canvas;
    this.scratch.width = width;
    this.scratch.height = height;
    this.scratch.getContext("2d")?.drawImage(this.canvas, 0, 0);
    this.fillBackground();
    this.drawMoved(this.scratch, 0, from, this.pixelSize(from), to);
  }

  /** Draws full-width rows of one view's picture where they belong in another view. */
  private drawMoved(
    source: HTMLCanvasElement,
    rowStart: number,
    from: ViewState,
    fromPixel: number,
    to: ViewState,
  ): void {
    const { width, height } = this.canvas;
    const toPixel = this.pixelSize(to);
    const scale = fromPixel / toPixel;
    // A speck, or a single pixel over everything.
    if (scale > 1e4 || scale < 1e-4) return;
    let left = toNumber(from.x - to.x) / toPixel + (width / 2) * (1 - scale);
    let top = toNumber(to.y - from.y) / toPixel + (height / 2) * (1 - scale) + rowStart * scale;
    if (scale === 1) {
      // Whole pixels, so that dragging does not blur the picture.
      left = Math.round(left);
      top = Math.round(top);
    }
    this.context.imageSmoothingEnabled = scale < 4;
    this.context.drawImage(source, left, top, source.width * scale, source.height * scale);
  }

  private schedule(): void {
    clearTimeout(this.timer);
    const job = this.job;
    const age = job ? performance.now() - job.startedAt : Infinity;
    if (!job || job.unfinished === 0 || age >= RESTART_MS) this.start();
    else this.timer = setTimeout(() => this.start(), RESTART_MS - age);
  }

  private start(): void {
    clearTimeout(this.timer);
    const { width, height } = this.canvas;
    if (!this.view || width < 2 || height < 2) return;
    const bands: number[] = [];
    for (let row = 0; row < height; row += BAND_ROWS) bands.push(row);
    // Middle rows last in the list, so they are taken first.
    const middle = (height - BAND_ROWS) / 2;
    bands.sort((a, b) => Math.abs(b - middle) - Math.abs(a - middle));
    const job: Job = {
      id: ++this.lastId,
      view: this.view,
      pixelSize: this.pixelSize(this.view),
      startedAt: performance.now(),
      waiting: [],
      unfinished: height,
      values: new Float32Array(width * height),
      roots: new Uint8Array(width * height),
    };
    this.job = job;
    this.onStatus("drawing");
    const byWorkers = () => {
      job.waiting = bands;
      // The chip may have drawn some rows before it gave up. They are drawn again.
      job.unfinished = height;
      for (const worker of this.idle.splice(0)) this.feed(worker);
    };
    const onGpu = this.gpu.draw({ ...this.requestFor(job), width, height }, {
      onRows: (rowStart, values) => this.take(job, { rowStart, values, roots: new Uint8Array(values.length) }),
      onRefused: byWorkers,
    });
    if (!onGpu) byWorkers();
  }

  private requestFor({ view, pixelSize }: Job) {
    return { kind: view.kind, params: view.params, maxIterations: iterationsFor(view), zoom: view.zoom, ...placeFor(view), pixelSize };
  }

  private feed(worker: Worker): void {
    const job = this.job;
    const rowStart = job?.waiting.pop();
    if (!job || rowStart === undefined) {
      this.idle.push(worker);
      return;
    }
    const { width, height } = this.canvas;
    const message: WorkerJob = {
      jobId: job.id,
      ...this.requestFor(job),
      width,
      height,
      rowStart,
      rowEnd: Math.min(height, rowStart + BAND_ROWS),
    };
    worker.postMessage(message);
  }

  private receive(worker: Worker, result: WorkerResult): void {
    const job = this.job;
    if (job && result.jobId === job.id) this.take(job, result);
    this.feed(worker);
  }

  private take(job: Job, rows: Rows): void {
    const { width } = this.canvas;
    const offset = rows.rowStart * width;
    job.values.set(rows.values, offset);
    job.roots.set(rows.roots, offset);
    job.unfinished -= rows.values.length / width;
    this.paintBand(job, rows);
    if (job.unfinished === 0) {
      // Paint once more in one piece, so contours join up between bands.
      if (job.view === this.view) this.paintAll(job);
      this.onStatus("done");
    }
  }

  private colour(job: Job, values: Float32Array, roots: Uint8Array): ImageData {
    const { width } = this.canvas;
    const image = new ImageData(width, values.length / width);
    const { relief } = this.view ?? job.view;
    colourise(values, roots, width, this.palette(job), hasRoots(job.view.kind), image.data, relief);
    return image;
  }

  private paintBand(job: Job, { values, roots, rowStart }: Rows): void {
    const image = this.colour(job, values, roots);
    if (job.view === this.view) {
      this.context.putImageData(image, 0, rowStart);
    } else if (this.view && this.view.kind === job.view.kind) {
      // The view has moved on since: still useful, but it belongs somewhere else.
      this.scratch.width = image.width;
      this.scratch.height = image.height;
      this.scratch.getContext("2d")?.putImageData(image, 0, 0);
      this.drawMoved(this.scratch, rowStart, job.view, job.pixelSize, this.view);
    }
  }

  private paintAll(job: Job): void {
    if (job.unfinished > 0) return;
    this.context.putImageData(this.colour(job, job.values, job.roots), 0, 0);
  }
}
