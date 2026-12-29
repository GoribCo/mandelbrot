/** The pictures shown on the pages. Shared by the scripts that draw files and the browser, which draws the places and other colours. No React, no DOM. */
import { FRACTALS } from "./config/fractals.ts";
import { HERO } from "./config/hero.ts";
import type { FractalKind, FractalParams } from "./fractals/index.ts";
import { homeView, pixelSizeFor } from "./view.ts";

export interface PagePicture {
  name: string;
  kind: FractalKind;
  params: FractalParams;
  x: number;
  y: number;
  zoom: number;
  /** The usual colours, if missing. */
  paletteId?: string;
  /** Whether it is a file in src/lib/images. The browser draws the others when they come into view. */
  file: boolean;
  /** Size in pixels, of the file if it has one. */
  width: number;
  height: number;
}

export const PAGE_PICTURES: readonly PagePicture[] = [
  ...FRACTALS.flatMap(({ slug, places, home: { x, y } }): PagePicture[] => {
    const { kind, params, zoom } = homeView(slug);
    return [
      { name: slug, kind, params, x, y, zoom, file: true, width: 1200, height: 900 },
      ...places.map((place) => ({
        name: `${slug}-${place.id}`,
        kind, x: place.x, y: place.y, zoom: place.zoom,
        params: { ...params, ...place.params },
        paletteId: place.paletteId,
        file: false, width: 800, height: 600,
      })),
    ];
  }),
  {
    name: "hero", kind: "mandelbrot", params: homeView("mandelbrot").params, x: HERO.x, y: HERO.y, zoom: 1,
    file: true, width: HERO.pixels, height: Math.round((HERO.pixels * HERO.height) / HERO.width),
  },
];

export function pictureNamed(name: string): PagePicture {
  const picture = PAGE_PICTURES.find((other) => other.name === name);
  if (!picture) throw new Error(`There is no picture "${name}".`);
  return picture;
}

/** Size of one pixel on the plane when the picture is drawn at a size. */
export function picturePixelSize(picture: PagePicture, width: number, height: number): number {
  return picture.name === "hero" ? HERO.width / width : pixelSizeFor(picture, width, height);
}
