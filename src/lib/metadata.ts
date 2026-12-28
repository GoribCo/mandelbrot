import type { Metadata } from "next";
import { SITE_NAME, absoluteUrl } from "@/config/site";

/** Metadata for one page. `path` starts and ends with a slash. */
export function pageMetadata({
  title, description, path, image, imageAlt,
}: {
  title: string;
  description: string;
  path: string;
  /** File name in public/og, without the extension. */
  image: string;
  imageAlt: string;
}): Metadata {
  const url = absoluteUrl(path);
  const picture = { url: absoluteUrl(`/og/${image}.png`), width: 1200, height: 630, alt: imageAlt };
  return {
    title: { absolute: path === "/" ? title : `${title} | ${SITE_NAME}` },
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: SITE_NAME, type: "website", locale: "en", images: [picture] },
    // Let search results show the full-size picture.
    robots: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
    twitter: { card: "summary_large_image", title, description, images: [picture] },
  };
}
