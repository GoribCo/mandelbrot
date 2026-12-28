import type { MetadataRoute } from "next";
import { FRACTALS } from "@/config/fractals";
import { absoluteUrl } from "@/config/site";
import { IMAGES } from "@/images";

export const dynamic = "force-static";

/** Imported pictures already carry the base path, so only the site's origin is missing. */
const imageUrl = (name: string) => new URL(IMAGES[name].src, absoluteUrl("/")).href;

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: absoluteUrl("/"), images: [imageUrl("hero")] },
    { url: absoluteUrl("/explorer/") },
    { url: absoluteUrl("/how-it-works/") },
    ...FRACTALS.map(({ slug, places }) => ({
      url: absoluteUrl(`/fractals/${slug}/`),
      images: [slug, ...places.map(({ id }) => `${slug}-${id}`)].map(imageUrl),
    })),
  ];
}
