import type { MetadataRoute } from "next";
import { FRACTALS } from "@/config/fractals";
import { PLACES, placePath } from "@/config/places";
import { SHEETS, sheetPath } from "@/config/sheets";
import { PLANT_PATH, SNOWFLAKE_PATH, absoluteUrl } from "@/config/site";
import { LANGUAGES, localPath } from "@/i18n/languages";
import { IMAGES } from "@/images";
import { pageLanguages } from "@/lib/metadata";

export const dynamic = "force-static";

/** Imported pictures already carry the base path, so only the site's origin is missing. */
const imageUrl = (name: string) => new URL(IMAGES[name].src, absoluteUrl("/")).href;

export default function sitemap(): MetadataRoute.Sitemap {
  const pages: { path: string; images?: string[] }[] = [
    { path: "/", images: ["hero"] },
    { path: "/gallery/" },
    { path: "/explorer/" },
    { path: "/how-it-works/" },
    { path: SNOWFLAKE_PATH },
    { path: PLANT_PATH },
    { path: "/classroom/" },
    ...SHEETS.map(({ id }) => ({ path: sheetPath(id) })),
    ...FRACTALS.map(({ slug, places }) => ({
      path: `/fractals/${slug}/`,
      images: [slug, ...places.map(({ id }) => `${slug}-${id}`)],
    })),
    ...PLACES.map(({ slug, id }) => ({ path: placePath(slug, id), images: [`${slug}-${id}`] })),
  ];
  return LANGUAGES.flatMap(({ code }) =>
    pages.map(({ path, images }) => ({
      url: absoluteUrl(localPath(code, path)),
      images: images?.map(imageUrl),
      alternates: { languages: pageLanguages(path) },
    })),
  );
}
