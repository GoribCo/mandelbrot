import type { MetadataRoute } from "next";
import { BASE_PATH, SITE_NAME } from "@/lib/config/site";
import { UI } from "@/lib/i18n";
import { localPath, type Lang } from "@/lib/i18n/languages";

/** Lets phones and computers install the site as an app, which opens in the language it was installed from. */
export function manifestResponse(lang: Lang): Response {
  const icon = (file: string, size: number, purpose: "any" | "maskable") =>
    ({ src: `${BASE_PATH}/icons/${file}.png`, sizes: `${size}x${size}`, type: "image/png", purpose }) as const;
  const manifest: MetadataRoute.Manifest = {
    name: SITE_NAME,
    short_name: UI[lang].nav.fractals,
    description: UI[lang].description,
    lang,
    // One app, whatever its language.
    id: `${BASE_PATH}/`,
    start_url: `${BASE_PATH}${localPath(lang, "/")}`,
    scope: `${BASE_PATH}/`,
    display: "standalone",
    background_color: "#f7fbfa",
    theme_color: "#f7fbfa",
    icons: [icon("192", 192, "any"), icon("512", 512, "any"), icon("maskable", 512, "maskable")],
  };
  return new Response(JSON.stringify(manifest), { headers: { "Content-Type": "application/manifest+json" } });
}
