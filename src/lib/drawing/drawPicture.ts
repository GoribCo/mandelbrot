/**
 * Draws the pictures on the pages that have no file: the places, and everything in other colours
 * than usual. Loaded only once such a picture comes into view.
 */
import { hasRoots, type FractalKind } from "@/lib/fractals";
import { colourise, findPalette } from "@/lib/palettes";
import { PAGE_PICTURES, picturePixelSize, type PagePicture } from "@/lib/pictures";
import { autoIterations } from "@/lib/view";
import type { WorkerJob, WorkerResult } from "./fractal.worker";
import { GpuDrawer } from "./GpuDrawer";
import { workerCount } from "./workerCount";

/** A picture before it is coloured. Kept, so that the next colours need no new calculation. */
interface Values {
  kind: FractalKind;
  width: number;
  height: number;
  values: Float32Array<ArrayBuffer>;
  roots: Uint8Array<ArrayBuffer>;
}

interface Job {
  id: number;
  picture: PagePicture;
  result: Values;
  nextRow: number;
  /** Rows still to come. */
  unfinished: number;
  /** How many places on the page still want it. */
  wanted: number;
  promise: Promise<Values>;
  resolve(values: Values): void;
  reject(reason: unknown): void;
}

const BAND_ROWS = 16;
const MAX_WIDTH = 1600;
/** Places with no file to go by. More takes some of them several seconds. */
const MAX_PLACE_WIDTH = 1200;
/** About 60 MB. */
const MAX_KEPT_PIXELS = 12e6;
/** Workers hold memory, so they go when there has been nothing to draw for this long. */
const IDLE_MS = 5000;

const kept = new Map<string, Values>();
/** Every picture goes to the graphics chip first. The ones it refuses go on to the workers. */
let gpuQueue: Job[] = [];
let onGpu: Job | null = null;
const gpu = new GpuDrawer();
let gpuTimer: ReturnType<typeof setTimeout> | undefined;
let queue: Job[] = [];
const running = new Map<number, Job>();
let workers: Worker[] = [];
let idle: Worker[] = [];
let lastId = 0;
let idleTimer: ReturnType<typeof setTimeout> | undefined;

function keep(name: string, values: Values): void {
  kept.delete(name);
  kept.set(name, values);
  let pixels = 0;
  for (const entry of kept.values()) pixels += entry.values.length;
  for (const [oldest, entry] of kept) {
    if (pixels <= MAX_KEPT_PIXELS || oldest === name) break;
    kept.delete(oldest);
    pixels -= entry.values.length;
  }
}

function stopWorkers(): void {
  for (const worker of workers) worker.terminate();
  workers = [];
  idle = [];
}

function fail(reason: unknown): void {
  stopWorkers();
  const jobs = [...running.values(), ...queue];
  running.clear();
  queue = [];
  for (const job of jobs) job.reject(reason);
}

function startWorkers(): void {
  clearTimeout(idleTimer);
  if (workers.length === 0) {
    const count = workerCount(8);
    workers = Array.from({ length: count }, () => {
      const worker = new Worker(new URL("./fractal.worker.ts", import.meta.url), { type: "module" });
      worker.onmessage = (event: MessageEvent<WorkerResult>) => receive(worker, event.data);
      worker.onerror = () => fail(new Error("A picture could not be drawn."));
      return worker;
    });
    idle = [...workers];
  }
  for (const worker of idle.splice(0)) feed(worker);
}

function feedGpu(): void {
  if (onGpu) return;
  clearTimeout(gpuTimer);
  const job = gpuQueue.shift();
  if (!job) {
    gpuTimer = setTimeout(() => gpu.stop(), IDLE_MS);
    return;
  }
  onGpu = job;
  const byWorkers = () => {
    onGpu = null;
    if (job.wanted > 0) {
      // The chip may have drawn some rows before it gave up. They are drawn again.
      job.unfinished = job.result.values.length / job.result.width;
      queue.push(job);
      startWorkers();
    }
    feedGpu();
  };
  const accepted = gpu.draw(requestFor(job), {
    onRows(rowStart, values) {
      job.result.values.set(values, rowStart * job.result.width);
      job.unfinished -= values.length / job.result.width;
      if (job.unfinished > 0) return;
      onGpu = null;
      finish(job);
      feedGpu();
    },
    onRefused: byWorkers,
  });
  if (!accepted) byWorkers();
}

function finish(job: Job): void {
  keep(job.picture.name, job.result);
  job.resolve(job.result);
}

function requestFor({ picture, result: { width, height } }: Job) {
  return {
    kind: picture.kind,
    params: picture.params,
    maxIterations: autoIterations(picture.kind, picture.zoom),
    zoom: picture.zoom,
    centerX: picture.x,
    centerY: picture.y,
    pixelSize: picturePixelSize(picture, width, height),
    width,
    height,
  };
}

function feed(worker: Worker): void {
  const job = queue[0];
  if (!job) {
    idle.push(worker);
    if (idle.length === workers.length) {
      clearTimeout(idleTimer);
      idleTimer = setTimeout(stopWorkers, IDLE_MS);
    }
    return;
  }
  const { height } = job.result;
  const rowStart = job.nextRow;
  running.set(job.id, job);
  job.nextRow += BAND_ROWS;
  if (job.nextRow >= height) queue.shift();
  const message: WorkerJob = {
    jobId: job.id,
    ...requestFor(job),
    rowStart,
    rowEnd: Math.min(height, job.nextRow),
  };
  worker.postMessage(message);
}

function receive(worker: Worker, { jobId, rowStart, values, roots }: WorkerResult): void {
  const job = running.get(jobId);
  if (job) {
    const offset = rowStart * job.result.width;
    job.result.values.set(values, offset);
    job.result.roots.set(roots, offset);
    job.unfinished -= values.length / job.result.width;
    if (job.unfinished === 0) {
      running.delete(jobId);
      finish(job);
    }
  }
  feed(worker);
}

function addJob(picture: PagePicture, width: number, height: number): Job {
  let resolve!: Job["resolve"];
  let reject!: Job["reject"];
  const promise = new Promise<Values>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  const job: Job = {
    id: ++lastId,
    picture,
    result: {
      kind: picture.kind, width, height,
      values: new Float32Array(width * height),
      roots: new Uint8Array(width * height),
    },
    nextRow: 0,
    unfinished: height,
    wanted: 0,
    promise, resolve, reject,
  };
  gpuQueue.push(job);
  return job;
}

async function valuesFor(picture: PagePicture, width: number, height: number, signal: AbortSignal): Promise<Values> {
  const known = kept.get(picture.name);
  if (known && known.width >= width) {
    keep(picture.name, known);
    return known;
  }
  const same = (job: Job) => job.picture === picture && job.result.width >= width;
  const job = [...gpuQueue, ...(onGpu ? [onGpu] : []), ...queue, ...running.values()].find(same) ?? addJob(picture, width, height);
  job.wanted++;
  signal.addEventListener("abort", () => {
    // Once started it is worth finishing, as its values are kept.
    if (--job.wanted > 0 || job.nextRow > 0) return;
    gpuQueue = gpuQueue.filter((other) => other !== job);
    queue = queue.filter((other) => other !== job);
  });
  feedGpu();
  return job.promise;
}

/**
 * The address of a picture drawn in the given colours, or null if it is no longer wanted.
 * `shownWidth` is its width on the page. The caller must revoke the address.
 */
export async function drawPicture(name: string, paletteId: string, shownWidth: number, signal: AbortSignal): Promise<string | null> {
  const picture = PAGE_PICTURES.find((other) => other.name === name);
  if (!picture || signal.aborted) return null;
  // Two pixels for each one shown: sharp on fine screens, smooth on others. In steps, to reuse values.
  const width = Math.min(picture.file ? picture.width : MAX_PLACE_WIDTH, MAX_WIDTH, Math.max(1, Math.ceil(shownWidth / 50)) * 100);
  const height = Math.round((width * picture.height) / picture.width);
  const drawn = await valuesFor(picture, width, height, signal);
  // Let the page answer clicks between two pictures.
  await new Promise((resolve) => setTimeout(resolve));
  if (signal.aborted) return null;
  const canvas = document.createElement("canvas");
  canvas.width = drawn.width;
  canvas.height = drawn.height;
  const context = canvas.getContext("2d", { alpha: false });
  if (!context) return null;
  const image = new ImageData(drawn.width, drawn.height);
  colourise(drawn.values, drawn.roots, drawn.width, findPalette(paletteId), hasRoots(drawn.kind), image.data);
  context.putImageData(image, 0, 0);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.92));
  return blob && !signal.aborted ? URL.createObjectURL(blob) : null;
}
