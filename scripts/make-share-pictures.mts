/**
 * Runs after `next build`. Makes the pictures that chats and social sites show beside a link
 * to a place, from the ones on the pages. They are not kept in the repository, as they
 * would double its size.
 */
import { mkdirSync } from "node:fs";
import sharp from "sharp";
import { PLACES, placeShareImage } from "../src/config/places.ts";

const WIDTH = 1200;
const HEIGHT = 630;
const picture = (slug: string, id: string) => `src/images/generated/${slug}-${id}.webp`;

mkdirSync("out/og/places", { recursive: true });
const waiting = [...PLACES];
await Promise.all(Array.from({ length: 8 }, async () => {
  for (let place = waiting.pop(); place; place = waiting.pop()) {
    await sharp(picture(place.slug, place.id)).resize(WIDTH, HEIGHT).jpeg({ quality: 84 }).toFile(`out/og/${placeShareImage(place.slug, place.id)}`);
  }
}));

// The gallery's own: every twelfth place, four across and three down.
const [columns, rows] = [4, 3];
const [width, height] = [WIDTH / columns, HEIGHT / rows];
const tiles = await Promise.all(PLACES.filter((_, i) => i % 12 === 5).slice(0, columns * rows).map(async ({ slug, id }, i) => ({
  input: await sharp(picture(slug, id)).resize(width, height).toBuffer(),
  left: (i % columns) * width,
  top: Math.floor(i / columns) * height,
})));
await sharp({ create: { width: WIDTH, height: HEIGHT, channels: 3, background: "#14313d" } })
  .composite(tiles).jpeg({ quality: 84 }).toFile("out/og/gallery.jpg");
console.log(`Made ${PLACES.length + 1} pictures for shared links.`);
