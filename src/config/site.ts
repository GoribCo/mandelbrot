/** From contents/site/data.yaml. */
import { SITE } from "../generated/site.ts";

export const SITE_ORIGIN = SITE.origin;
export const SITE_NAME = SITE.name;
/** Who makes the site. */
export const MAKER = SITE.maker;

/** The pages for making a fractal. */
export const SNOWFLAKE_PATH = "/draw-a-snowflake/";
export const PLANT_PATH = "/grow-a-plant/";

export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Full address of a page or public file, including the base path. */
export function absoluteUrl(path: string): string {
  return `${SITE_ORIGIN}${BASE_PATH}${path}`;
}

/** File in out/og with the picture of a place, by the name of the picture. The build draws it. */
export const shareImageOf = (picture: string) => `places/${picture}.jpg`;
