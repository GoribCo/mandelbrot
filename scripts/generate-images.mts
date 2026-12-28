/**
 * Draws every still picture on the site with the same formulas as the explorer.
 * Run `pnpm images` after changing a formula or a palette. To redraw only some
 * of them, name them: `pnpm images julia tricorn-west-horn`.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { Worker, isMainThread, parentPort } from "node:worker_threads";
import sharp from "sharp";
import { FRACTALS, findFractal } from "../src/config/fractals.ts";
import { HERO } from "../src/config/hero.ts";
import { renderRows, type FractalKind, type FractalParams } from "../src/lib/formulas.ts";
import { colourise, findPalette } from "../src/lib/palettes.ts";
import { PAGE_PICTURES, picturePixelSize } from "../src/lib/pictures.ts";
import { autoIterations, homeView, infoFor, pixelSizeFor } from "../src/lib/view.ts";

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
  const pixels = new Uint8Array(width * height * 4);
  colourise(values, roots, width, findPalette(picture.paletteId ?? null), kind === "newton", pixels);
  const image = sharp(pixels, { raw: { width, height, channels: 4 } })
    .resize(picture.width, picture.height)
    .removeAlpha();
  await (picture.file.endsWith(".png")
    ? image.png({ palette: true, quality: 90 })
    : image.webp({ quality: 82 })
  ).toFile(picture.file);
}

function listPictures(): Picture[] {
  const pictures: Picture[] = [];
  const og = { width: 1200, height: 630 };
  const home = (kind: FractalKind) => ({ ...homeView(kind), x: infoFor(kind).home.x, y: infoFor(kind).home.y });
  for (const picture of PAGE_PICTURES) {
    pictures.push({
      ...picture,
      file: `src/images/generated/${picture.name}.webp`,
      pixelSize: picturePixelSize(picture, picture.width, picture.height),
    });
  }
  for (const { slug } of FRACTALS) pictures.push({ ...home(slug), file: `public/og/${slug}.png`, ...og });
  const mandelbrot = home("mandelbrot");
  const [seahorse, elephant] = FRACTALS[0].places;
  const hero = { ...mandelbrot, x: HERO.x, y: HERO.y };
  pictures.push({ ...hero, file: "public/og/home.png", ...og });
  pictures.push({ ...mandelbrot, x: seahorse.x, y: seahorse.y, zoom: 100, file: "public/og/explorer.png", ...og });
  pictures.push({ ...mandelbrot, x: elephant.x, y: elephant.y, zoom: 60, file: "public/og/how-it-works.png", ...og });
  return pictures;
}

/** Static imports, so that Next.js adds the base path and the sizes itself. */
function writeIndex(pictures: Picture[]): void {
  const names = pictures
    .map(({ file }) => file.match(/^src\/images\/generated\/(.+)\.webp$/)?.[1])
    .filter((name) => name !== undefined);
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

/** Browsers ask for favicon.ico even on sites with an SVG icon. It is a small header around PNG files. */
async function drawFavicon(svg: string, file: string): Promise<void> {
  const sizes = [16, 32, 48];
  const images = await Promise.all(sizes.map((size) =>
    sharp(Buffer.from(svg), { density: 1200 }).resize(size, size).ensureAlpha().png().toBuffer()));
  const header = Buffer.alloc(6 + 16 * sizes.length);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(sizes.length, 4);
  let offset = header.length;
  images.forEach((image, i) => {
    const entry = 6 + 16 * i;
    header.writeUInt8(sizes[i], entry);
    header.writeUInt8(sizes[i], entry + 1);
    header.writeUInt16LE(1, entry + 4);
    header.writeUInt16LE(32, entry + 6);
    header.writeUInt32LE(image.length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += image.length;
  });
  writeFileSync(file, Buffer.concat([header, ...images]));
}

/** App icons, from the browser tab icon. Phones crop them, so these have no rounded corners. */
async function drawIcons(): Promise<void> {
  const icon = readFileSync("src/app/icon.svg", "utf8");
  const svg = icon.replace(' rx="4"', "");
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
    drawFavicon(icon, "src/app/favicon.ico"),
  ]);
}

if (isMainThread) {
  await drawIcons();
  writeIndex(listPictures());
  mkdirSync("src/images/generated", { recursive: true });
  mkdirSync("public/og", { recursive: true });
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
