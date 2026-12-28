/** Packs H.264 frames into an MP4 file, with the index first so that it plays while loading. No React, no DOM. */

export interface Mp4Frame {
  data: Uint8Array<ArrayBuffer>;
  /** Can be shown without the frames before it. */
  key: boolean;
  /** Place in the order of showing. Frames come in the order of decoding. */
  shownAt: number;
}

export interface Mp4Video {
  width: number;
  height: number;
  fps: number;
  /** The encoder's own description of the stream (an avcC record). */
  description: Uint8Array<ArrayBuffer>;
  /** How colours are written, as numbers from the H.264 standard. */
  colour: { primaries: number; transfer: number; matrix: number; fullRange: boolean };
  frames: readonly Mp4Frame[];
}

type Part = number[] | Uint8Array<ArrayBuffer>;

/** Time units in each frame. Common players expect finer units than whole frames. */
const TICKS = 512;

const u16 = (value: number) => [(value >>> 8) & 255, value & 255];
const u32 = (value: number) => [(value >>> 24) & 255, (value >>> 16) & 255, (value >>> 8) & 255, value & 255];
const letters = (text: string) => [...text].map((letter) => letter.charCodeAt(0));
const zeros = (count: number) => new Array<number>(count).fill(0);
/** No rotation, no scaling. */
const MATRIX = [0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000].flatMap(u32);

function box(type: string, ...parts: Part[]): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(8 + parts.reduce((sum, part) => sum + part.length, 0));
  bytes.set([...u32(bytes.length), ...letters(type)]);
  let at = 8;
  for (const part of parts) {
    bytes.set(part, at);
    at += part.length;
  }
  return bytes;
}

/** A box that starts with a version and flags. */
const fullBox = (type: string, version: number, flags: number, ...parts: Part[]) =>
  box(type, u32(version * 0x1000000 + flags), ...parts);

function table(type: string, version: number, rows: number[][]): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(4 + rows.reduce((sum, row) => sum + row.length * 4, 0));
  const view = new DataView(bytes.buffer);
  view.setUint32(0, rows.length);
  let at = 4;
  for (const row of rows) for (const value of row) {
    view.setInt32(at, value);
    at += 4;
  }
  return fullBox(type, version, 0, bytes);
}

function index({ width, height, fps, description, colour, frames }: Mp4Video, dataStart: number): Uint8Array<ArrayBuffer> {
  const timescale = fps * TICKS;
  const duration = frames.length * TICKS;
  const colours = box("colr", letters("nclx"), u16(colour.primaries), u16(colour.transfer), u16(colour.matrix), [colour.fullRange ? 128 : 0]);
  const entry = box("avc1",
    zeros(6), u16(1), zeros(16), u16(width), u16(height),
    // 72 dots an inch, one frame in a sample, no name, 24 bits of colour.
    u32(0x480000), u32(0x480000), u32(0), u16(1), zeros(32), u16(24), u16(0xffff),
    box("avcC", description), colours);
  const reordered = frames.some(({ shownAt }, i) => shownAt !== i);
  const samples = box("stbl",
    fullBox("stsd", 0, 0, u32(1), entry),
    table("stts", 0, [[frames.length, TICKS]]),
    ...(reordered ? [table("ctts", 1, frames.map(({ shownAt }, i) => [1, (shownAt - i) * TICKS]))] : []),
    table("stss", 0, frames.flatMap(({ key }, i) => (key ? [[i + 1]] : []))),
    table("stsc", 0, [[1, frames.length, 1]]),
    fullBox("stsz", 0, 0, u32(0), u32(frames.length), frames.flatMap(({ data }) => u32(data.length))),
    table("stco", 0, [[dataStart]]));
  return box("moov",
    fullBox("mvhd", 0, 0, zeros(8), u32(timescale), u32(duration), u32(0x10000), u16(0x100), zeros(10), MATRIX, zeros(24), u32(2)),
    box("trak",
      // Flags: switched on, and part of the film.
      fullBox("tkhd", 0, 3, zeros(8), u32(1), u32(0), u32(duration), zeros(16), MATRIX, u32(width * 0x10000), u32(height * 0x10000)),
      box("mdia",
        // Language: undetermined.
        fullBox("mdhd", 0, 0, zeros(8), u32(timescale), u32(duration), u16(0x55c4), u16(0)),
        fullBox("hdlr", 0, 0, u32(0), letters("vide"), zeros(12), letters("Video"), [0]),
        box("minf",
          fullBox("vmhd", 0, 1, zeros(8)),
          box("dinf", fullBox("dref", 0, 0, u32(1), fullBox("url ", 0, 1))),
          samples))));
}

/** The parts of the file, in order. */
export function packMp4(video: Mp4Video): Uint8Array<ArrayBuffer>[] {
  const type = box("ftyp", letters("isom"), u32(0x200), letters("isomiso2avc1mp41"));
  const dataSize = 8 + video.frames.reduce((sum, { data }) => sum + data.length, 0);
  // The index has the same size whatever the start it names.
  const dataStart = type.length + index(video, 0).length + 8;
  return [type, index(video, dataStart), new Uint8Array([...u32(dataSize), ...letters("mdat")]), ...video.frames.map(({ data }) => data)];
}
