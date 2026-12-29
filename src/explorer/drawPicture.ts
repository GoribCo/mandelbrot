/**
 * Draws the pictures on the pages that have no file: the places, and everything in other colours
 * than usual. Loaded only once such a picture comes into view.
 */
import type { FractalKind } from "@/lib/formulas";
import { colourise, findPalette } from "@/lib/palettes";
import { PAGE_PICTURES, picturePixelSize, type PagePicture } from "@/lib/pictures";
import { autoIterations } from "@/lib/view";
import type { WorkerJob, WorkerResult } from "./fractal.worker";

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
    const count = Math.min(8, Math.max(1, (navigator.hardwareConcurrency || 4) - 1));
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
  const { picture, result: { width, height } } = job;
  const rowStart = job.nextRow;
  running.set(job.id, job);
  job.nextRow += BAND_ROWS;
  if (job.nextRow >= height) queue.shift();
  const message: WorkerJob = {
    jobId: job.id,
    kind: picture.kind,
    params: picture.params,
    maxIterations: autoIterations(picture.kind, picture.zoom),
    centerX: picture.x,
    centerY: picture.y,
    pixelSize: picturePixelSize(picture, width, height),
    width,
    height,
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
    if (--job.unfinished === 0) {
      running.delete(jobId);
      keep(job.picture.name, job.result);
      job.resolve(job.result);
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
    unfinished: Math.ceil(height / BAND_ROWS),
    wanted: 0,
    promise, resolve, reject,
  };
  queue.push(job);
  return job;
}

async function valuesFor(picture: PagePicture, width: number, height: number, signal: AbortSignal): Promise<Values> {
  const known = kept.get(picture.name);
  if (known && known.width >= width) {
    keep(picture.name, known);
    return known;
  }
  const same = (job: Job) => job.picture === picture && job.result.width >= width;
  const job = queue.find(same) ?? [...running.values()].find(same) ?? addJob(picture, width, height);
  job.wanted++;
  signal.addEventListener("abort", () => {
    // Once started it is worth finishing, as its values are kept.
    if (--job.wanted === 0 && job.nextRow === 0) queue = queue.filter((other) => other !== job);
  });
  startWorkers();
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
  colourise(drawn.values, drawn.roots, drawn.width, findPalette(paletteId), drawn.kind === "newton", image.data);
  context.putImageData(image, 0, 0);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.92));
  return blob && !signal.aborted ? URL.createObjectURL(blob) : null;
}
