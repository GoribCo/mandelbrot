/** Writes a PNG file row by row, so that a picture may be larger than a canvas can be. No React, no DOM. */
const SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const INCHES_IN_METRE = 39.3701;
const CHANNELS = 3;

const CRC_TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n;
});

function chunk(type: string, data: ArrayLike<number>): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(data.length + 12);
  const view = new DataView(bytes.buffer);
  view.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) bytes[4 + i] = type.charCodeAt(i);
  bytes.set(data, 8);
  let crc = -1;
  for (let i = 4; i < data.length + 8; i++) crc = CRC_TABLE[(crc ^ bytes[i]) & 255] ^ (crc >>> 8);
  view.setUint32(data.length + 8, ~crc);
  return bytes;
}

const u32 = (value: number) => [(value >>> 24) & 255, (value >>> 16) & 255, (value >>> 8) & 255, value & 255];

/** The guess of a byte from its neighbours that the PNG standard calls Paeth. */
function paeth(left: number, above: number, corner: number): number {
  const toLeft = Math.abs(above - corner);
  const toAbove = Math.abs(left - corner);
  const toCorner = Math.abs(left + above - 2 * corner);
  return toLeft <= toAbove && toLeft <= toCorner ? left : toAbove <= toCorner ? above : corner;
}

export const canWritePng = () => typeof CompressionStream === "function";

export class PngWriter {
  private readonly parts: Uint8Array<ArrayBuffer>[];
  private readonly writer: WritableStreamDefaultWriter<BufferSource>;
  private readonly packed: Promise<void>;
  private above: Uint8Array;

  /** `dots` for each inch tells printers how large the picture is meant to be. */
  constructor(private readonly width: number, height: number, dots: number) {
    const perMetre = u32(Math.round(dots * INCHES_IN_METRE));
    this.parts = [
      new Uint8Array(SIGNATURE),
      // 8 bits for each of red, green and blue.
      chunk("IHDR", [...u32(width), ...u32(height), 8, 2, 0, 0, 0]),
      chunk("sRGB", [0]),
      chunk("pHYs", [...perMetre, ...perMetre, 1]),
    ];
    this.above = new Uint8Array(width * CHANNELS);
    const { readable, writable } = new CompressionStream("deflate");
    this.writer = writable.getWriter();
    this.packed = this.collect(readable.getReader());
    // Met in `finish`. Until then, this keeps an error from counting as unhandled.
    this.packed.catch(() => {});
  }

  private async collect(reader: ReadableStreamDefaultReader<Uint8Array>): Promise<void> {
    for (let next = await reader.read(); !next.done; next = await reader.read()) this.parts.push(chunk("IDAT", next.value));
  }

  /** Adds the next rows, given as RGBA. Ready for more once the promise resolves. */
  async write(rgba: ArrayLike<number>): Promise<void> {
    const { width } = this;
    const length = width * CHANNELS;
    const rows = rgba.length / 4 / width;
    const out = new Uint8Array(rows * (length + 1));
    // Three ways to store a row as differences. The one with the smallest differences packs best.
    const tries = [1, 2, 4].map((filter) => ({ filter, bytes: new Uint8Array(length) }));
    let current = new Uint8Array(length);
    for (let row = 0; row < rows; row++) {
      for (let x = 0, from = row * width * 4, to = 0; x < width; x++, from += 4) {
        current[to++] = rgba[from];
        current[to++] = rgba[from + 1];
        current[to++] = rgba[from + 2];
      }
      const { above } = this;
      const [sub, up, best] = tries.map(({ bytes }) => bytes);
      const sums = [0, 0, 0];
      for (let i = 0; i < length; i++) {
        const left = i < CHANNELS ? 0 : current[i - CHANNELS];
        const corner = i < CHANNELS ? 0 : above[i - CHANNELS];
        sub[i] = current[i] - left;
        up[i] = current[i] - above[i];
        best[i] = current[i] - paeth(left, above[i], corner);
        sums[0] += sub[i] < 128 ? sub[i] : 256 - sub[i];
        sums[1] += up[i] < 128 ? up[i] : 256 - up[i];
        sums[2] += best[i] < 128 ? best[i] : 256 - best[i];
      }
      const { filter, bytes } = tries[sums.indexOf(Math.min(...sums))];
      out[row * (length + 1)] = filter;
      out.set(bytes, row * (length + 1) + 1);
      this.above = current;
      current = above as Uint8Array<ArrayBuffer>;
    }
    await this.writer.write(out);
  }

  async finish(): Promise<Blob> {
    await this.writer.close();
    await this.packed;
    return new Blob([...this.parts, chunk("IEND", [])], { type: "image/png" });
  }

  /** Gives up, and lets go of the memory. */
  stop(): void {
    this.writer.abort().catch(() => {});
    this.parts.length = 0;
  }
}
