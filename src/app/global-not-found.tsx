import type { Metadata } from "next";
import { EarlyScript } from "@/components/EarlyScript";
import { NotFoundText } from "@/components/NotFoundText";
import { SITE_NAME } from "@/lib/config/site";
import { UI } from "@/lib/i18n";
import { LANGUAGES, htmlAttributes, type Lang } from "@/lib/i18n/languages";
import { fontClasses } from "@/lib/fonts";
import { siteViewport } from "@/components/views/SiteLayout";

export const metadata: Metadata = {
  title: `${UI.en.notFound.title} | ${SITE_NAME}`,
  description: UI.en.notFound.text,
};
export const viewport = siteViewport;

/** The host sends this one page for every wrong address, so it holds all the languages. */
export default function GlobalNotFound() {
  const texts = Object.fromEntries(LANGUAGES.map(({ code }) => [code, UI[code].notFound])) as Record<Lang, typeof UI.en.notFound>;
  return (
    <html {...htmlAttributes("en")} className={fontClasses("en")} data-scroll-behavior="smooth" suppressHydrationWarning>
      <body suppressHydrationWarning><EarlyScript /><main><NotFoundText texts={texts} /></main></body>
    </html>
  );
}
