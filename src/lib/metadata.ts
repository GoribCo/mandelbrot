import type { Metadata } from "next";
import { SITE_NAME, absoluteUrl } from "@/lib/config/site";
import { LANGUAGES, languageInfo, localPath, type Lang } from "@/lib/i18n/languages";

/** The same page in every language, for search engines. */
export function pageLanguages(path: string): Record<string, string> {
  return {
    ...Object.fromEntries(LANGUAGES.map(({ code }) => [code, absoluteUrl(localPath(code, path))])),
    "x-default": absoluteUrl(path),
  };
}

/** Metadata for one page. `path` is the English one, and starts and ends with a slash. */
export function pageMetadata({
  lang, title, description, path, image, imageAlt,
}: {
  lang: Lang;
  title: string;
  description: string;
  path: string;
  /** File name in public/og, or made by scripts/make-share-pictures.mts. */
  image: string;
  imageAlt: string;
}): Metadata {
  const url = absoluteUrl(localPath(lang, path));
  const picture = { url: absoluteUrl(`/og/${image}`), width: 1200, height: 630, alt: imageAlt };
  return {
    title: { absolute: path === "/" ? title : `${title} | ${SITE_NAME}` },
    description,
    alternates: { canonical: url, languages: pageLanguages(path) },
    openGraph: {
      title, description, url, siteName: SITE_NAME, type: "website", images: [picture],
      locale: languageInfo(lang).og,
      alternateLocale: LANGUAGES.filter(({ code }) => code !== lang).map(({ og }) => og),
    },
    // Let search results show the full-size picture.
    robots: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
    twitter: { card: "summary_large_image", title, description, images: [picture] },
  };
}
