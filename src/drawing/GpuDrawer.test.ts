import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { Picture } from "./gpu";

/** Stands in for the worker that has the graphics chip. */
class FakeWorker {
  static all: FakeWorker[] = [];
  onmessage: ((event: { data: unknown }) => void) | null = null;
  terminated = false;
  jobs: { id: number }[] = [];
  constructor() {
    FakeWorker.all.push(this);
  }
  postMessage(job: { id: number }) {
    this.jobs.push(job);
  }
  terminate() {
    this.terminated = true;
  }
  /** Sends some finished rows of the newest picture. */
  answer(rowStart: number, rows: number) {
    this.onmessage?.({ data: { id: this.jobs.at(-1)!.id, width: 10, rowStart, values: new Float32Array(rows * 10) } });
  }
}

const PICTURE = {
  kind: "mandelbrot", params: { juliaRe: 0, juliaIm: 0, phoenixC: 0, phoenixP: 0, power: 3, sequence: "AB" },
  maxIterations: 100, centerX: 0, centerY: 0, pixelSize: 0.01, width: 10, height: 20,
} as unknown as Picture;

async function drawer() {
  // A new copy each time, as it remembers a chip that does not work.
  vi.resetModules();
  const { GpuDrawer } = await import("./GpuDrawer.ts");
  return new GpuDrawer();
}

beforeEach(() => {
  FakeWorker.all = [];
  vi.useFakeTimers();
  vi.stubGlobal("Worker", FakeWorker);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("keeps the chip after a picture is finished, however long nothing happens", async () => {
  const gpu = await drawer();
  const answers = { onRows: vi.fn(), onRefused: vi.fn() };
  expect(gpu.draw(PICTURE, answers)).toBe(true);
  FakeWorker.all[0].answer(0, 16);
  FakeWorker.all[0].answer(16, 4);
  vi.advanceTimersByTime(60_000);
  expect(answers.onRows).toHaveBeenCalledTimes(2);
  expect(answers.onRefused).not.toHaveBeenCalled();
  expect(gpu.draw(PICTURE, answers)).toBe(true);
  expect(FakeWorker.all).toHaveLength(1);
});

it("gives up on a chip that stops in the middle of a picture", async () => {
  const gpu = await drawer();
  const answers = { onRows: vi.fn(), onRefused: vi.fn() };
  gpu.draw(PICTURE, answers);
  FakeWorker.all[0].answer(0, 16);
  vi.advanceTimersByTime(3000);
  expect(answers.onRefused).toHaveBeenCalledTimes(1);
  expect(FakeWorker.all[0].terminated).toBe(true);
  expect(gpu.draw(PICTURE, answers)).toBe(false);
});
