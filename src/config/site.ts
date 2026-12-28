/** Change this if the site moves to another account or a custom domain. */
export const SITE_ORIGIN = "https://goribco.github.io";
export const SITE_NAME = "Fractal Charts";
export const COPYRIGHT = "© 2026 GoribCo";

export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Full address of a page or public file, including the base path. */
export function absoluteUrl(path: string): string {
  return `${SITE_ORIGIN}${BASE_PATH}${path}`;
}
