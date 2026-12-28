import { inflateSync, crc32 } from "node:zlib";
import { expect, it } from "vitest";
import { PngWriter } from "./png.ts";

/** Reads a file back the way the standard says, checking every checksum. */
function read(file: Buffer) {
  expect(file.toString("latin1", 1, 4)).toBe("PNG");
  const chunks: { type: string; data: Buffer }[] = [];
  for (let at = 8; at < file.length;) {
    const length = file.readUInt32BE(at);
    const body = file.subarray(at + 4, at + 8 + length);
    expect(file.readUInt32BE(at + 8 + length)).toBe(crc32(body));
    chunks.push({ type: body.toString("latin1", 0, 4), data: body.subarray(4) });
    at += length + 12;
  }
  const header = chunks[0].data;
  const [width, height] = [header.readUInt32BE(0), header.readUInt32BE(4)];
  const raw = inflateSync(Buffer.concat(chunks.filter(({ type }) => type === "IDAT").map(({ data }) => data)));
  const line = width * 3;
  expect(raw.length).toBe(height * (line + 1));
  const pixels = new Uint8Array(height * line);
  const filters = new Set<number>();
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (line + 1)];
    filters.add(filter);
    for (let x = 0; x < line; x++) {
      const left = x >= 3 ? pixels[y * line + x - 3] : 0;
      const above = y ? pixels[(y - 1) * line + x] : 0;
      const corner = y && x >= 3 ? pixels[(y - 1) * line + x - 3] : 0;
      const p = left + above - corner;
      const near = [left, above, corner].reduce((best, value) => (Math.abs(p - value) < Math.abs(p - best) ? value : best));
      pixels[y * line + x] = raw[y * (line + 1) + 1 + x] + [0, left, above, 0, near][filter];
    }
  }
  return { types: chunks.map(({ type }) => type), chunks, width, height, pixels, filters };
}

it("writes rows in several parts that read back the same", async () => {
  const [width, height] = [37, 40];
  const rgba = new Uint8ClampedArray(width * height * 4);
  // Slopes sideways, slopes downwards, then noise, so that every kind of row occurs.
  for (let i = 0; i < width * height; i++) {
    const [x, y] = [i % width, Math.floor(i / width)];
    const value = y < 12 ? (x * x) / 6 : y < 24 ? y * 9 + (x % 5) * 40 : x * 3 + y * 4 + ((i * 7919) % 13);
    rgba.set([value, 255 - value, (value * 3) % 256, 255], i * 4);
  }
  const writer = new PngWriter(width, height, 300);
  for (const [from, to] of [[0, 1], [1, 17], [17, 40]]) await writer.write(rgba.subarray(from * width * 4, to * width * 4));
  const file = read(Buffer.from(await (await writer.finish()).arrayBuffer()));
  expect([file.width, file.height]).toEqual([width, height]);
  expect([...file.pixels]).toEqual([...rgba].filter((_, i) => i % 4 !== 3));
  expect(file.filters.size).toBeGreaterThan(1);
  expect(file.types.slice(0, 4)).toEqual(["IHDR", "sRGB", "pHYs", "IDAT"]);
  expect(file.types.at(-1)).toBe("IEND");
  // 300 dots an inch.
  expect(file.chunks[2].data.readUInt32BE(0)).toBe(11811);
});
