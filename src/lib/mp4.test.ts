import { expect, it } from "vitest";
import { packMp4, type Mp4Video } from "./mp4.ts";

const video: Mp4Video = {
  width: 1080, height: 1920, fps: 30,
  description: new Uint8Array([1, 100, 0, 40, 255]),
  colour: { primaries: 1, transfer: 1, matrix: 1, fullRange: false },
  frames: [3, 5, 2].map((length, i) => ({ data: new Uint8Array(length).fill(i + 1), key: i === 0, shownAt: i })),
};

function join(parts: Uint8Array[]): Buffer {
  return Buffer.concat(parts);
}

/** Every box by its path, checking that the sizes add up. */
function boxes(file: Buffer, from = 0, to = file.length, path = ""): Map<string, Buffer> {
  const found = new Map<string, Buffer>();
  let at = from;
  while (at < to) {
    const size = file.readUInt32BE(at);
    const name = `${path}${file.toString("latin1", at + 4, at + 8)}`;
    expect(size).toBeGreaterThanOrEqual(8);
    found.set(name, file.subarray(at + 8, at + size));
    if (/(moov|trak|mdia|minf|stbl)$/.test(name)) for (const [key, value] of boxes(file, at + 8, at + size, `${name}/`)) found.set(key, value);
    at += size;
  }
  expect(at).toBe(to);
  return found;
}

const STBL = "moov/trak/mdia/minf/stbl/";

it("puts the index first and points it at the frames", () => {
  const file = join(packMp4(video));
  const found = boxes(file);
  expect([...found.keys()].filter((name) => !name.includes("/"))).toEqual(["ftyp", "moov", "mdat"]);
  const start = found.get(`${STBL}stco`)!.readUInt32BE(8);
  expect([...file.subarray(start)]).toEqual([1, 1, 1, 2, 2, 2, 2, 2, 3, 3]);
  const sizes = found.get(`${STBL}stsz`)!;
  expect([12, 16, 20].map((at) => sizes.readUInt32BE(at))).toEqual([3, 5, 2]);
  expect(found.has(`${STBL}ctts`)).toBe(false);
});

it("records the length and size", () => {
  const found = boxes(join(packMp4(video)));
  const head = found.get("moov/mvhd")!;
  expect(head.readUInt32BE(16) / head.readUInt32BE(12)).toBeCloseTo(3 / 30);
  const track = found.get("moov/trak/tkhd")!;
  expect([track.readUInt32BE(track.length - 8) / 65536, track.readUInt32BE(track.length - 4) / 65536]).toEqual([1080, 1920]);
});

it("keeps the order of showing where it differs", () => {
  const frames = video.frames.map((frame, i) => ({ ...frame, shownAt: [0, 2, 1][i] }));
  const order = boxes(join(packMp4({ ...video, frames }))).get(`${STBL}ctts`)!;
  expect([12, 20, 28].map((at) => order.readInt32BE(at))).toEqual([0, 512, -512]);
});
