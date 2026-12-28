/** Change this if the site moves to another account or a custom domain. */
export const SITE_ORIGIN = "https://goribco.github.io";
export const SITE_NAME = "Fractal Charts";
export const SITE_DESCRIPTION =
  "Free charts of 24 fractals, from the Mandelbrot set to the Koch snowflake, with formulas, pictures and an explorer that zooms up to a trillion times.";

/** Who makes the site. */
export const MAKER = {
  name: "GoribCo",
  url: "https://goribco.github.io/",
  github: "https://github.com/GoribCo",
  copyright: "© 2026 GoribCo",
};

export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Full address of a page or public file, including the base path. */
export function absoluteUrl(path: string): string {
  return `${SITE_ORIGIN}${BASE_PATH}${path}`;
}
