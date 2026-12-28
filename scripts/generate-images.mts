/**
 * Draws every still picture on the site with the same formulas as the explorer.
 * Run `pnpm images` after changing a formula or a palette. To redraw only some
 * of them, name them: `pnpm images julia tricorn-west-horn`.
 *
 * `public/pictures` holds each picture again in the other colours, for people who choose them in
 * the settings. src/components/Recoloured.tsx picks the file.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { Worker, isMainThread, parentPort } from "node:worker_threads";
import sharp from "sharp";
import { FRACTALS, findFractal } from "../src/config/fractals.ts";
import { HERO } from "../src/config/hero.ts";
import { renderRows, type FractalKind, type FractalParams } from "../src/lib/formulas.ts";
import { DEFAULT_PALETTE, PALETTES, colourise, findPalette, type Palette } from "../src/lib/palettes.ts";
import { autoIterations, homeView, pixelSizeFor } from "../src/lib/view.ts";

interface Picture {
  file: string;
  kind: FractalKind;
  params: FractalParams;
  x: number;
  y: number;
  zoom: number;
  width: number;
  height: number;
  paletteId?: string;
  /** Overrides the size worked out from the zoom. */
  pixelSize?: number;
}

/** Each pixel averages this many samples across and down. */
const SAMPLES = 2;

async function draw(picture: Picture): Promise<void> {
  const { kind, params, x, y, zoom } = picture;
  const width = picture.width * SAMPLES;
  const height = picture.height * SAMPLES;
  const pixelSize = picture.pixelSize
    ? picture.pixelSize / SAMPLES
    : pixelSizeFor({ kind, zoom }, width, height);
  const { values, roots } = renderRows({
    kind, params, pixelSize, width, height,
    // Shapes built in levels stop at the smallest piece that shows. More would only add specks.
    maxIterations: autoIterations(kind, zoom) * (findFractal(kind)?.levels ? 1 : 2),
    centerX: x, centerY: y, rowStart: 0, rowEnd: height,
  });
  const save = async (palette: Palette, file: string, quality: number) => {
    const pixels = new Uint8Array(width * height * 4);
    colourise(values, roots, width, palette, kind === "newton", pixels);
    const image = sharp(pixels, { raw: { width, height, channels: 4 } })
      .resize(picture.width, picture.height)
      .removeAlpha();
    await (file.endsWith(".png") ? image.png({ palette: true, quality: 90 }) : image.webp({ quality })).toFile(file);
  };
  const own = findPalette(picture.paletteId ?? null);
  await save(own, picture.file, 82);
  const name = pageName(picture);
  if (!name) return; // Pictures for link previews have one set of colours.
  for (const palette of PALETTES) {
    if (palette !== own && palette !== DEFAULT_PALETTE) await save(palette, `public/pictures/${palette.id}/${name}.webp`, 75);
  }
}

/** The name of a picture shown on a page. */
const pageName = ({ file }: Picture) => file.match(/^src\/images\/generated\/(.+)\.webp$/)?.[1];

function listPictures(): Picture[] {
  const pictures: Picture[] = [];
  const og = { width: 1200, height: 630 };
  for (const { slug, places } of FRACTALS) {
    const home = homeView(slug);
    pictures.push({ ...home, file: `src/images/generated/${slug}.webp`, width: 1200, height: 900 });
    pictures.push({ ...home, file: `public/og/${slug}.png`, ...og });
    for (const place of places) {
      pictures.push({
        kind: slug, x: place.x, y: place.y, zoom: place.zoom,
        params: { ...home.params, ...place.params },
        paletteId: place.paletteId,
        file: `src/images/generated/${slug}-${place.id}.webp`, width: 800, height: 600,
      });
    }
  }
  const mandelbrot = homeView("mandelbrot");
  const [seahorse, elephant] = FRACTALS[0].places;
  const hero = { ...mandelbrot, x: HERO.x, y: HERO.y };
  pictures.push({
    ...hero, file: "src/images/generated/hero.webp", pixelSize: HERO.width / HERO.pixels,
    width: HERO.pixels, height: Math.round((HERO.pixels * HERO.height) / HERO.width),
  });
  pictures.push({ ...hero, file: "public/og/home.png", ...og });
  pictures.push({ ...mandelbrot, x: seahorse.x, y: seahorse.y, zoom: 100, file: "public/og/explorer.png", ...og });
  pictures.push({ ...mandelbrot, x: elephant.x, y: elephant.y, zoom: 60, file: "public/og/how-it-works.png", ...og });
  return pictures;
}

/** Static imports, so that Next.js adds the base path and the sizes itself. */
function writeIndex(pictures: Picture[]): void {
  const names = pictures.map(pageName).filter((name) => name !== undefined);
  writeFileSync(
    "src/images/index.ts",
    [
      "// Written by scripts/generate-images.mts. Do not edit.",
      'import type { StaticImageData } from "next/image";',
      ...names.map((name, i) => `import image${i} from "./generated/${name}.webp";`),
      "",
      "export const IMAGES: Record<string, StaticImageData> = {",
      ...names.map((name, i) => `  "${name}": image${i},`),
      "};",
      "",
    ].join("\n"),
  );
}

/** App icons, from the browser tab icon. Phones crop them, so these have no rounded corners. */
async function drawIcons(): Promise<void> {
  const svg = readFileSync("src/app/icon.svg", "utf8").replace(' rx="4"', "");
  const save = (source: string, size: number, file: string) =>
    sharp(Buffer.from(source), { density: 1200 }).resize(size, size).png().toFile(file);
  // Maskable icons may lose their outer tenth, so the drawing gets extra room.
  const roomy = svg.replace("<g ", '<g transform="translate(3.2 3.2) scale(0.8)" ');
  mkdirSync("public/icons", { recursive: true });
  await Promise.all([
    save(svg, 192, "public/icons/192.png"),
    save(svg, 512, "public/icons/512.png"),
    save(roomy, 512, "public/icons/maskable.png"),
    save(roomy, 180, "src/app/apple-icon.png"),
  ]);
}

if (isMainThread) {
  await drawIcons();
  writeIndex(listPictures());
  mkdirSync("src/images/generated", { recursive: true });
  mkdirSync("public/og", { recursive: true });
  for (const { id } of PALETTES) if (id !== DEFAULT_PALETTE.id) mkdirSync(`public/pictures/${id}`, { recursive: true });
  const wanted = process.argv.slice(2);
  const queue = listPictures().filter(
    ({ file }) => wanted.length === 0 || wanted.some((name) => file.includes(name)),
  );
  const total = queue.length;
  const threads = Math.min(total, Math.max(1, Math.floor(availableParallelism() / 2)));
  await Promise.all(
    Array.from({ length: threads }, () =>
      new Promise<void>((resolve, reject) => {
        const worker = new Worker(new URL(import.meta.url));
        const next = () => {
          const picture = queue.shift();
          if (picture) worker.postMessage(picture);
          else void worker.terminate().then(() => resolve());
        };
        worker.on("message", next);
        worker.on("error", reject);
        next();
      }),
    ),
  );
  console.log(`Drew ${total} pictures.`);
} else {
  parentPort!.on("message", async (picture: Picture) => {
    await draw(picture);
    parentPort!.postMessage("done");
  });
}
