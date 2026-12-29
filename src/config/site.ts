/** Change this if the site moves to another account or a custom domain. */
export const SITE_ORIGIN = "https://goribco.github.io";
export const SITE_NAME = "Fractal Charts";
export const SITE_DESCRIPTION =
  "Free charts of 32 fractals, from the Mandelbrot set to the Koch snowflake, with formulas, pictures and an explorer with very deep zoom.";

/** Who makes the site. */
export const MAKER = {
  name: "GoribCo",
  url: "https://goribco.github.io/",
  github: "https://github.com/GoribCo",
  copyright: "© 2026 GoribCo",
};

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
