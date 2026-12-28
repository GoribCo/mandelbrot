/**
 * Runs after `next build`. Makes the pictures that chats and social sites show beside a link
 * to a place or a classroom sheet, from the ones on the pages. They are not kept in the repository, as they
 * would double its size.
 */
import { mkdirSync } from "node:fs";
import sharp from "sharp";
import { SHEETS } from "../src/config/sheets.ts";
import { PLACES, placeShareImage } from "../src/config/places.ts";

const WIDTH = 1200;
const HEIGHT = 630;
const picture = (name: string) => `src/images/generated/${name}.webp`;

mkdirSync("out/og/places", { recursive: true });
mkdirSync("out/og/classroom", { recursive: true });
const waiting = [
  ...PLACES.map(({ slug, id }) => ({ from: `${slug}-${id}`, to: placeShareImage(slug, id) })),
  ...SHEETS.map(({ id, picture }) => ({ from: picture, to: `classroom/${id}.jpg` })),
];
const count = waiting.length + 2;
await Promise.all(Array.from({ length: 8 }, async () => {
  for (let next = waiting.pop(); next; next = waiting.pop()) {
    await sharp(picture(next.from)).resize(WIDTH, HEIGHT).jpeg({ quality: 84 }).toFile(`out/og/${next.to}`);
  }
}));

/** One picture made of many, side by side. */
async function mosaic(file: string, names: string[], columns: number): Promise<void> {
  const rows = names.length / columns;
  const [width, height] = [WIDTH / columns, HEIGHT / rows];
  const tiles = await Promise.all(names.map(async (name, i) => ({
    input: await sharp(picture(name)).resize(width, height).toBuffer(),
    left: (i % columns) * width,
    top: Math.floor(i / columns) * height,
  })));
  await sharp({ create: { width: WIDTH, height: HEIGHT, channels: 3, background: "#14313d" } })
    .composite(tiles).jpeg({ quality: 84 }).toFile(`out/og/${file}`);
}
await mosaic("gallery.jpg", PLACES.filter((_, i) => i % 12 === 5).slice(0, 12).map(({ slug, id }) => `${slug}-${id}`), 4);
await mosaic("classroom.jpg", SHEETS.map(({ picture: name }) => name), 3);
console.log(`Made ${count} pictures for shared links.`);
