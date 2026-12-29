import type { MetadataRoute } from "next";
import { FRACTALS } from "@/lib/config/fractals";
import { HISTORY_PATH } from "@/lib/config/history";
import { INFO_IDS, INFO } from "@/lib/config/info";
import { PLACES, placePath } from "@/lib/config/places";
import { SHEETS, sheetPath } from "@/lib/config/sheets";
import { PLANT_PATH, SNOWFLAKE_PATH, absoluteUrl, shareImageOf } from "@/lib/config/site";
import { LANGUAGES, localPath } from "@/lib/i18n/languages";
import { IMAGES } from "@/lib/images";
import { pageLanguages } from "@/lib/metadata";

export const dynamic = "force-static";

/** Places have no file on their pages, so list the one for shared links. Imported files already carry the base path. */
const imageUrl = (name: string) => {
  const file = IMAGES[name]?.src;
  return file ? new URL(file, absoluteUrl("/")).href : absoluteUrl(`/og/${shareImageOf(name)}`);
};

export default function sitemap(): MetadataRoute.Sitemap {
  const pages: { path: string; images?: string[] }[] = [
    { path: "/", images: ["hero"] },
    { path: "/fractals/" },
    { path: "/gallery/" },
    { path: "/explorer/" },
    { path: "/make/" },
    { path: "/learn/" },
    { path: "/how-it-works/" },
    { path: SNOWFLAKE_PATH },
    { path: PLANT_PATH },
    { path: HISTORY_PATH },
    { path: "/classroom/" },
    ...INFO_IDS.map((id) => ({ path: INFO[id].path })),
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
