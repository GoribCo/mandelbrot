import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/config/site";

export const dynamic = "force-static";

/**
 * Crawlers read robots.txt only at the root of a domain, so this file has no effect
 * under goribco.github.io/mandelbrot/. It is here for a move to a custom domain.
 */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/" }, sitemap: absoluteUrl("/sitemap.xml") };
}
