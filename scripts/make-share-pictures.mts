/**
 * Runs after `next build`. Makes the pictures that chats and social sites show beside a link to a
 * place or a classroom sheet. The pages also use those of places where no scripts run. They are not
 * kept in the repository. Drawing the places takes a minute or more, so finished ones are kept in
 * CACHE until the place or the way of drawing changes.
 */
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync } from "node:fs";
import { availableParallelism } from "node:os";
import sharp from "sharp";
import { INFO, INFO_IDS } from "../src/lib/config/info.ts";
import { SHEETS } from "../src/lib/config/sheets.ts";
import { PLACES } from "../src/lib/config/places.ts";
import { shareImageOf } from "../src/lib/config/site.ts";
import { plantSvg, snowflakeSvg } from "../src/lib/designSvg.ts";
import { PAGE_PICTURES, picturePixelSize, pictureNamed } from "../src/lib/pictures.ts";
import { PLANTS } from "../src/lib/plant.ts";
import { LINES } from "../src/lib/snowflake.ts";
import { autoIterations } from "../src/lib/view.ts";
import { drawFiles, type PictureFile } from "./draw.mts";

const WIDTH = 1200;
const HEIGHT = 630;
/** The deploy workflow keeps this folder from one run to the next. */
const CACHE = "node_modules/.cache/share-pictures";

mkdirSync("out/og/places", { recursive: true });
mkdirSync("out/og/classroom", { recursive: true });
mkdirSync(CACHE, { recursive: true });

/** Everything besides the place itself that decides how a picture looks. */
const WAY = [...readdirSync("src/lib/fractals", { recursive: true, encoding: "utf8" }).filter((file) => file.endsWith(".ts") && !file.endsWith(".test.ts")).sort().map((file) => `src/lib/fractals/${file}`),
  "src/lib/palettes.ts", "src/lib/view.ts", "scripts/draw.mts"]
  .map((file) => readFileSync(file, "utf8")).join();
const places = PAGE_PICTURES.filter(({ file }) => !file).map(({ name, ...place }) => {
  const picture: Omit<PictureFile, "file"> = {
    kind: place.kind, params: place.params, x: place.x, y: place.y, zoom: place.zoom, paletteId: place.paletteId,
    // As wide as on the pages, with less above and below.
    pixelSize: (picturePixelSize({ name, ...place }, place.width, place.height) * place.width) / WIDTH,
    width: WIDTH, height: HEIGHT, samples: 4 / 3,
  };
  const key = createHash("sha256").update(WAY).update(JSON.stringify(picture)).update(String(autoIterations(place.kind, place.zoom))).digest("hex").slice(0, 16);
  return { name, picture, saved: `${name}.${key}.jpg` };
});
const missing = places.filter(({ saved }) => !existsSync(`${CACHE}/${saved}`));
// Under another name until all are done, so that a stopped build leaves no half picture behind.
await drawFiles(missing.map(({ picture, saved }) => ({ ...picture, file: `${CACHE}/new-${saved}` })),
  process.env.CI ? availableParallelism() : undefined);
for (const { saved } of missing) renameSync(`${CACHE}/new-${saved}`, `${CACHE}/${saved}`);
const current = new Set(places.map(({ saved }) => saved));
for (const file of readdirSync(CACHE)) if (!current.has(file)) rmSync(`${CACHE}/${file}`);
for (const { name, saved } of places) copyFileSync(`${CACHE}/${saved}`, `out/og/${shareImageOf(name)}`);

const picture = (name: string) => pictureNamed(name).file ? `src/lib/images/generated/${name}.webp` : `out/og/${shareImageOf(name)}`;
await Promise.all(SHEETS.map(({ id, picture: name }) =>
  sharp(picture(name)).resize(WIDTH, HEIGHT).jpeg({ quality: 84 }).toFile(`out/og/classroom/${id}.jpg`)));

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
await mosaic("fractals.jpg", ["mandelbrot", "burning-ship", "julia", "newton", "collatz", "apollonian-gasket"], 3);
await mosaic("learn.jpg", ["julia", "apollonian-gasket", "sierpinski-triangle"], 3);
await Promise.all(INFO_IDS.map((id) => sharp(picture(INFO[id].picture)).resize(WIDTH, HEIGHT).jpeg({ quality: 84 }).toFile(`out/og/${id}.jpg`)));
await mosaic("history.jpg", ["apollonian-gasket", "newton", "koch-snowflake", "julia-rabbit", "mandelbrot", "barnsley-fern"], 3);
await mosaic("classroom.jpg", SHEETS.map(({ picture: name }) => name), 3);

/** Drawings side by side, for the pages where people make their own. */
async function row(file: string, drawings: string[]): Promise<void> {
  const width = WIDTH / drawings.length;
  await sharp({ create: { width: WIDTH, height: HEIGHT, channels: 3, background: "#14313d" } })
    .composite(drawings.map((svg, i) => ({ input: Buffer.from(svg), left: i * width, top: 0 }))).jpeg({ quality: 88 }).toFile(`out/og/${file}`);
}
await row("snowflakes.jpg", (["koch", "spikes", "blocks"] as const).map((line, i) =>
  snowflakeSvg({ base: (["hexagon", "triangle", "square"] as const)[i], line: LINES[line], inwards: false, steps: 4, colours: ["night", "ember", "chart"][i] }, WIDTH / 3, HEIGHT)));
await row("plants.jpg", (["tree", "fern", "bush"] as const).map((plant, i) => plantSvg({ ...PLANTS[plant], colours: ["chart", "night", "ember"][i] }, WIDTH / 3, HEIGHT)));
await row("make.jpg", [snowflakeSvg({ base: "hexagon", line: LINES.koch, inwards: false, steps: 4, colours: "night" }, WIDTH / 2, HEIGHT), plantSvg({ ...PLANTS.tree, colours: "chart" }, WIDTH / 2, HEIGHT)]);
console.log(`Made ${places.length + SHEETS.length + INFO_IDS.length + 8} pictures for shared links. Drew ${missing.length} places; the others were kept from the last build.`);
