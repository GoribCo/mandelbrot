/**
 * Draws the picture files of the site: every whole fractal, the chart on the home page, and what
 * shared links show. Browsers draw the places themselves.
 * Run `pnpm images` after changing a formula or a palette. To redraw only some
 * of them, name them: `pnpm images julia tricorn`.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { FRACTALS } from "../src/lib/config/fractals.ts";
import { HERO } from "../src/lib/config/hero.ts";
import type { FractalKind } from "../src/lib/fractals/index.ts";
import { PAGE_PICTURES, picturePixelSize } from "../src/lib/pictures.ts";
import { homeView, infoFor } from "../src/lib/view.ts";
import { drawFiles, type PictureFile } from "./draw.mts";

function listPictures(): PictureFile[] {
  const pictures: PictureFile[] = [];
  const og = { width: 1200, height: 630 };
  const home = (kind: FractalKind) => ({ ...homeView(kind), x: infoFor(kind).home.x, y: infoFor(kind).home.y });
  for (const picture of PAGE_PICTURES.filter(({ file }) => file)) {
    pictures.push({
      ...picture,
      file: `src/lib/images/generated/${picture.name}.webp`,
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
function writeIndex(pictures: PictureFile[]): void {
  const names = pictures
    .map(({ file }) => file.match(/^src\/lib\/images\/generated\/(.+)\.webp$/)?.[1])
    .filter((name) => name !== undefined);
  writeFileSync(
    "src/lib/images/index.ts",
    [
      "// Written by scripts/generate-images.mts. Do not edit.",
      'import type { StaticImageData } from "next/image";',
      ...names.map((name, i) => `import image${i} from "./generated/${name}.webp";`),
      "",
      "export const IMAGES: Partial<Record<string, StaticImageData>> = {",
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

await drawIcons();
writeIndex(listPictures());
mkdirSync("src/lib/images/generated", { recursive: true });
mkdirSync("public/og", { recursive: true });
const wanted = process.argv.slice(2);
const pictures = listPictures().filter(
  ({ file }) => wanted.length === 0 || wanted.some((name) => file.includes(name)),
);
await drawFiles(pictures);
console.log(`Drew ${pictures.length} pictures.`);
