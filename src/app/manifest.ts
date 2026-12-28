import type { MetadataRoute } from "next";
import { BASE_PATH, SITE_DESCRIPTION, SITE_NAME } from "@/config/site";

export const dynamic = "force-static";

/** Lets phones and computers install the site as an app. */
export default function manifest(): MetadataRoute.Manifest {
  const icon = (file: string, size: number, purpose: "any" | "maskable") =>
    ({ src: `${BASE_PATH}/icons/${file}.png`, sizes: `${size}x${size}`, type: "image/png", purpose }) as const;
  return {
    name: SITE_NAME,
    short_name: "Fractals",
    description: SITE_DESCRIPTION,
    id: `${BASE_PATH}/`,
    start_url: `${BASE_PATH}/`,
    scope: `${BASE_PATH}/`,
    display: "standalone",
    background_color: "#f7fbfa",
    theme_color: "#f7fbfa",
    icons: [icon("192", 192, "any"), icon("512", 512, "any"), icon("maskable", 512, "maskable")],
  };
}
